-- inscunter: Der Stand für viele Menschen.
--
-- Bisher schickte welt() jedes Profil und jedes Treffen der letzten 400 Tage an jedes Gerät.
-- Mit 100 000 Konten wären das 36 MB und 2 Sekunden pro Abruf gewesen (gemessen, siehe README).
-- Jetzt besteht der Stand aus zwei Teilen:
--   1. Der gemeinsame Teil (neueste Beiträge, Stories von heute, kommende Treffen) ist für alle gleich.
--      Er wird höchstens alle 20 Sekunden neu gerechnet und dazwischen aus `zwischenstand` gelesen.
--   2. Der eigene Teil: Eigenes, wem ich folge, meine Treffen. Klein, weil er nur einen Menschen betrifft.
-- Profile kommen nur mit, wenn sie im Stand vorkommen. Wer sonst gesucht oder angesehen wird,
-- kommt über leute_suchen() und profil().

-- ---------- Verzeichnisse ----------

create index if not exists reels_author_taken_idx on public.reels (author, taken_at desc);
drop index if exists public.reels_author_idx;
create index if not exists likes_user_idx on public.likes (user_id);
create index if not exists comments_author_idx on public.comments (author, at desc);
create index if not exists stories_author_idx on public.stories (author, at desc);
create index if not exists meetups_host_idx on public.meetups (host, start desc);
create extension if not exists pg_trgm with schema extensions;
create index if not exists profiles_suche_idx on public.profiles
  using gin ((lower(name || ' ' || username || ' ' || region || ' ' || coalesce(about, ''))) extensions.gin_trgm_ops);

-- Der gerechnete gemeinsame Teil. Niemand liest die Tabelle direkt: Es gibt keine Regel dafür.
create table if not exists public.zwischenstand (
  key text primary key,
  at timestamptz not null,
  inhalt jsonb not null
);
alter table public.zwischenstand enable row level security;

-- ---------- Bausteine ----------

-- Voll: mit Titelbild, Satz und Zahl der Folgenden (für ein Profil). Sonst nur, was eine Zeile oder ein Kreis braucht.
create or replace function public.leute_json(ids uuid[], voll boolean default true) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(case when voll then jsonb_build_object(
    'id', p.id, 'username', p.username, 'name', p.name, 'about', p.about, 'region', p.region,
    'avatar', p.avatar, 'photo', p.photo, 'sample', p.sample,
    'followers', p.followers_base + (select count(*) from public.follows f where f.followee = p.id))
    else jsonb_build_object('id', p.id, 'username', p.username, 'name', p.name, 'region', p.region, 'avatar', p.avatar, 'sample', p.sample) end), '[]'::jsonb)
  from public.profiles p where p.id = any (ids)
$$;

create or replace function public.reels_json(ids text[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.taken_at desc), '[]'::jsonb)
  from (select id, author, slides, parts, caption, taken_at, meetup_id, track, song from public.reels where id = any (ids)) x
$$;

create or replace function public.stories_json(ids text[]) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.at asc), '[]'::jsonb)
  from (select id, author, media, parts, at, meetup_id, song from public.stories where id = any (ids)) x
$$;

-- Die neuesten zwanzig Kommentare je Beitrag.
create or replace function public.kommentare_json(reel_ids text[], ohne text[] default '{}') returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(x) order by x.at asc), '[]'::jsonb)
  from (select c.id, c.reel_id, c.author, c.body, c.at, c.loop, c.meetup_id
        from unnest(reel_ids) r(id)
        cross join lateral (select * from public.comments k where k.reel_id = r.id order by k.at desc limit 20) c
        where not (c.id = any (ohne))) x
$$;

-- Den genauen Treffpunkt sieht nur, wer ein Konto hat. Ob ich gefehlt habe, sehe nur ich.
create or replace function public.treffen_json(ids text[], ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'host', m.host, 'title', m.title, 'short', m.short, 'runde', m.runde, 'start', m.start,
    'duration_min', m.duration_min, 'place', m.place,
    'region', m.region, 'facts', m.facts, 'capacity', m.capacity, 'cover', m.cover, 'form', m.form,
    'after', m.after, 'way', m.way, 'sample', m.sample,
    'with', coalesce((select jsonb_agg(a.user_id order by a.created_at) from public.attendance a where a.meetup_id = m.id and not a.missed), '[]'::jsonb),
    'missed', case when ich is null then '[]'::jsonb else
      coalesce((select jsonb_agg(a.user_id) from public.attendance a where a.meetup_id = m.id and a.missed and a.user_id = ich), '[]'::jsonb) end)
    order by m.start), '[]'::jsonb)
  from public.meetups m where m.id = any (ids)
$$;

-- Alle Menschen, die in einem Stück Stand vorkommen.
create or replace function public.vorkommende(teil jsonb) returns uuid[]
language sql immutable as $$
  select coalesce(array_agg(distinct v::uuid), '{}') from (
    select x->>'author' v from jsonb_array_elements(coalesce(teil->'reels', '[]')) x
    union all select x->>'author' from jsonb_array_elements(coalesce(teil->'stories', '[]')) x
    union all select x->>'author' from jsonb_array_elements(coalesce(teil->'comments', '[]')) x
    union all select x->>'host' from jsonb_array_elements(coalesce(teil->'meetups', '[]')) x
    union all select w from jsonb_array_elements(coalesce(teil->'meetups', '[]')) x, jsonb_array_elements_text(x->'with') w
  ) t where v is not null
$$;

create or replace function public.ids_in(teil jsonb) returns text[]
language sql immutable as $$
  select coalesce(array_agg(x->>'id'), '{}') from jsonb_array_elements(coalesce(teil, '[]')) x
$$;

-- ---------- Der gemeinsame Teil ----------

create or replace function public.welt_basis() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r_ids text[]; s_ids text[]; m_ids text[];
  teil jsonb;
begin
  select coalesce(array_agg(id), '{}') into r_ids from (select id from public.reels order by taken_at desc limit 200) x;
  select coalesce(array_agg(id), '{}') into s_ids from (select id from public.stories where at > now() - interval '24 hours' order by at desc limit 200) x;
  -- Was noch kommt oder gerade läuft, das nächste zuerst; dazu die Treffen, aus denen die Beiträge sind.
  select coalesce(array_agg(distinct id), '{}') into m_ids from (
    (select id from public.meetups where start > now() - interval '1 day' and start + make_interval(mins => duration_min) > now() order by start limit 200)
    union all
    (select meetup_id from public.reels where id = any (r_ids) and meetup_id is not null)
    union all
    (select meetup_id from public.stories where id = any (s_ids) and meetup_id is not null)
  ) x;
  teil := jsonb_build_object(
    'reels', public.reels_json(r_ids),
    'stories', public.stories_json(s_ids),
    'meetups', public.treffen_json(m_ids, null),
    'comments', public.kommentare_json(r_ids));
  return teil || jsonb_build_object('users', public.leute_json(public.vorkommende(teil), false));
end $$;

-- ---------- welt(): gemeinsamer Teil plus das Eigene ----------

-- Antwort: { now, me, mine, basis_at, basis, eigen }. basis ist null, wenn das Gerät diesen Stand schon hat (`stand`).
drop function if exists public.welt();
create or replace function public.welt(stand text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  basis jsonb;
  basis_at timestamptz;
  eigen jsonb;
  r_ids text[]; s_ids text[]; m_ids text[]; c_ids text[]; u_ids uuid[];
  b_reels text[]; b_stories text[]; b_comments text[]; b_users text[];
begin
  select z.inhalt, z.at into basis, basis_at from public.zwischenstand z where z.key = 'basis';
  if basis is null or basis_at < now() - interval '20 seconds' then
    -- Nur einer rechnet neu. Alle anderen nehmen so lange den Stand von eben.
    if pg_try_advisory_xact_lock(hashtext('inscunter.basis')) then
      begin
        perform public.beispiel_pflegen();
      exception when others then
        raise warning 'beispiel_pflegen: %', sqlerrm;
      end;
      basis := public.welt_basis();
      insert into public.zwischenstand (key, at, inhalt) values ('basis', now(), basis)
      on conflict (key) do update set at = excluded.at, inhalt = excluded.inhalt;
    elsif basis is null then
      basis := public.welt_basis();
    end if;
  end if;

  basis_at := coalesce(basis_at, now());
  if ich is null then
    return jsonb_build_object('now', now(), 'me', null, 'mine', null, 'eigen', null, 'basis_at', basis_at,
      'basis', case when stand = basis_at::text then null else basis || jsonb_build_object(
        'meetups', coalesce((select jsonb_agg(m || jsonb_build_object('place', '', 'way', null)) from jsonb_array_elements(basis->'meetups') m), '[]'::jsonb)) end);
  end if;

  b_reels := public.ids_in(basis->'reels');
  b_stories := public.ids_in(basis->'stories');
  b_comments := public.ids_in(basis->'comments');
  b_users := public.ids_in(basis->'users');

  -- Eigenes und von denen, denen ich folge
  select coalesce(array_agg(id), '{}') into r_ids from (
    (select id from public.reels where author = ich order by taken_at desc limit 200)
    union
    (select r.id from public.reels r where r.author in (select followee from public.follows where follower = ich) order by r.taken_at desc limit 100)
  ) x where not (id = any (b_reels));
  select coalesce(array_agg(id), '{}') into s_ids from (
    select id from public.stories s where s.at > now() - interval '24 hours'
      and (s.author = ich or s.author in (select followee from public.follows where follower = ich))
    order by s.at desc limit 100
  ) x where not (id = any (b_stories));
  -- Meine Treffen (eingeladen, dabei, gemerkt), kommende von denen, denen ich folge, und die aus meinen Beiträgen.
  -- Treffen stehen auch dann hier, wenn sie schon im gemeinsamen Teil sind: Nur hier steht, ob ich gefehlt habe.
  select coalesce(array_agg(distinct id), '{}') into m_ids from (
    (select id from public.meetups where host = ich and start > now() - interval '400 days' order by start desc limit 300)
    union all
    (select a.meetup_id from public.attendance a join public.meetups m on m.id = a.meetup_id
      where a.user_id = ich and m.start > now() - interval '400 days' order by m.start desc limit 300)
    union all
    (select target from public.saves where user_id = ich and kind = 'treffen' limit 300)
    union all
    (select m.id from public.meetups m where m.host in (select followee from public.follows where follower = ich)
      and m.start > now() order by m.start limit 100)
    union all
    (select meetup_id from public.reels where id = any (r_ids) and meetup_id is not null)
  ) x;
  select coalesce(array_agg(id), '{}') into c_ids from (
    select id from public.comments where author = ich order by at desc limit 300
  ) x where not (id = any (b_comments));

  eigen := jsonb_build_object(
    'reels', public.reels_json(r_ids),
    'stories', public.stories_json(s_ids),
    'meetups', public.treffen_json(m_ids, ich),
    'comments', public.kommentare_json(r_ids, b_comments)
      || coalesce((select jsonb_agg(to_jsonb(x)) from (select c.id, c.reel_id, c.author, c.body, c.at, c.loop, c.meetup_id
           from public.comments c where c.id = any (c_ids)) x), '[]'::jsonb));
  select coalesce(array_agg(distinct u), '{}') into u_ids from (
    select unnest(public.vorkommende(eigen)) u
    union all (select followee from public.follows where follower = ich limit 1000)
  ) x where not (u::text = any (b_users)) and u <> ich;

  return jsonb_build_object(
    'now', now(),
    'me', ich,
    'basis_at', basis_at,
    'basis', case when stand = basis_at::text then null else basis end,
    -- Ich selbst immer voll: Die Zahl meiner Folgenden steht nur hier.
    'eigen', eigen || jsonb_build_object('users', public.leute_json(u_ids, false) || public.leute_json(array[ich], true)),
    'mine', jsonb_build_object(
      'profile', (select to_jsonb(p) - 'followers_base' - 'created_at' from public.profiles p where p.id = ich),
      'likes', coalesce((select jsonb_agg(l.reel_id) from public.likes l where l.user_id = ich), '[]'::jsonb),
      'saves', coalesce((select jsonb_agg(s.target) from public.saves s where s.user_id = ich and s.kind = 'reel'), '[]'::jsonb),
      'saved_meetups', coalesce((select jsonb_agg(s.target) from public.saves s where s.user_id = ich and s.kind = 'treffen'), '[]'::jsonb),
      'follows', coalesce((select jsonb_agg(f.followee) from public.follows f where f.follower = ich), '[]'::jsonb),
      'admin', public.is_admin()));
end $$;

-- ---------- Nachladen: ein Profil, eine Suche ----------

-- Ein Mensch mit seinen Beiträgen und den Treffen, bei denen er war. Nur mit Konto.
create or replace function public.profil(wer uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  r_ids text[]; m_ids text[];
  teil jsonb;
begin
  if ich is null then raise exception 'ohne_konto' using errcode = 'P0001'; end if;
  select coalesce(array_agg(id), '{}') into r_ids from (select id from public.reels where author = wer order by taken_at desc limit 60) x;
  select coalesce(array_agg(distinct id), '{}') into m_ids from (
    (select id from public.meetups where host = wer and start > now() - interval '400 days' order by start desc limit 100)
    union all
    (select a.meetup_id from public.attendance a join public.meetups m on m.id = a.meetup_id
      where a.user_id = wer and m.start > now() - interval '400 days' order by m.start desc limit 100)
  ) x;
  teil := jsonb_build_object(
    'reels', public.reels_json(r_ids),
    'meetups', public.treffen_json(m_ids, ich),
    'comments', public.kommentare_json(r_ids));
  return teil || jsonb_build_object('users', public.leute_json(public.vorkommende(teil) || wer));
end $$;

-- Der Feed ist endlos: die nächsten dreissig Beiträge vor einem Zeitpunkt, mit Kommentaren und Menschen.
create or replace function public.mehr_beitraege(vor timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  r_ids text[];
  teil jsonb;
begin
  select coalesce(array_agg(id), '{}') into r_ids from (select id from public.reels where taken_at < vor order by taken_at desc limit 30) x;
  teil := jsonb_build_object('reels', public.reels_json(r_ids), 'comments', public.kommentare_json(r_ids));
  return teil || jsonb_build_object('users', public.leute_json(public.vorkommende(teil), false));
end $$;

-- Gefunden wird, wer einen Beitrag zeigt oder mit mir draussen war. Höchstens zwanzig.
create or replace function public.leute_suchen(q text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  muster text := lower(btrim(regexp_replace(coalesce(q, ''), '^@+', '')));
  ids uuid[];
begin
  if char_length(muster) < 2 or char_length(muster) > 40 then return jsonb_build_object('users', '[]'::jsonb, 'reels', '[]'::jsonb); end if;
  muster := replace(replace(replace(muster, '\', '\\'), '%', '\%'), '_', '\_');
  select coalesce(array_agg(id), '{}') into ids from (
    select p.id from public.profiles p
    where lower(p.name || ' ' || p.username || ' ' || p.region || ' ' || coalesce(p.about, '')) like '%' || muster || '%'
      and p.id is distinct from ich
      and (exists (select 1 from public.reels r where r.author = p.id)
           or (ich is not null and exists (select 1 from public.attendance a join public.attendance b on b.meetup_id = a.meetup_id
                                           where a.user_id = ich and b.user_id = p.id and not a.missed and not b.missed)))
    order by (lower(p.name) like muster || '%' or p.username like muster || '%') desc, p.name
    limit 20
  ) x;
  -- Mit dem neuesten Beitrag: Er macht sie in der App auffindbar und zeigt, was sie machen.
  return jsonb_build_object(
    'users', public.leute_json(ids),
    'reels', public.reels_json(coalesce((select array_agg(r.id) from unnest(ids) u(id)
      cross join lateral (select id from public.reels where author = u.id order by taken_at desc limit 1) r), '{}')));
end $$;

revoke all on function public.leute_json(uuid[], boolean), public.reels_json(text[]), public.stories_json(text[]),
  public.kommentare_json(text[], text[]), public.treffen_json(text[], uuid), public.vorkommende(jsonb), public.ids_in(jsonb),
  public.welt_basis(), public.welt(text), public.profil(uuid), public.leute_suchen(text), public.mehr_beitraege(timestamptz) from public;
grant execute on function public.welt(text), public.leute_suchen(text), public.mehr_beitraege(timestamptz) to anon, authenticated;
grant execute on function public.profil(uuid) to authenticated;
