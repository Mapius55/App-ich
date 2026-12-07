-- Altersgruppen. Wer ein Treffen anlegt, kann es nur für 14- bis 17-Jährige oder nur für Erwachsene öffnen.
-- Die Gruppe gibt man beim Konto an (selbst angegeben, Annahme: ohne Ausweis). Der Server prüft sie bei jeder Zusage.
-- Wer nicht zur Gruppe gehört, sieht weder Treffpunkt noch Weg noch wer kommt.

alter table public.meetups add column if not exists fuer text not null default 'alle';
alter table public.meetups drop constraint if exists meetups_fuer_check;
alter table public.meetups add constraint meetups_fuer_check check (fuer in ('alle', 'u18', 'ab18'));

create table if not exists public.alter_angabe (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  gruppe text not null check (gruppe in ('u18', 'ab18')),
  at timestamptz not null default now()
);
alter table public.alter_angabe enable row level security;
revoke all on public.alter_angabe from anon, authenticated;
-- Einmal angeben, nur selbst lesen. Ändern geht nicht über die App.
grant select, insert on public.alter_angabe to authenticated;
drop policy if exists "eigene Angabe lesen" on public.alter_angabe;
create policy "eigene Angabe lesen" on public.alter_angabe for select to authenticated using (user_id = auth.uid());
drop policy if exists "einmal angeben" on public.alter_angabe;
create policy "einmal angeben" on public.alter_angabe for insert to authenticated with check (user_id = auth.uid());

create or replace function public.gruppe_von(u uuid) returns text
language sql stable security definer set search_path = public as $$
  select a.gruppe from public.alter_angabe a where a.user_id = u
$$;

-- Darf diese Person das Treffen ganz sehen? Gäste sehen den Treffpunkt ohnehin nie.
create or replace function public.passt_fuer(fuer text, ich uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select fuer = 'alle' or ich is null or fuer = public.gruppe_von(ich)
$$;

-- Neues Treffen: nur für alle oder für die eigene Gruppe.
create or replace function public.meetups_fuer() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.fuer := coalesce(new.fuer, 'alle');
  if new.fuer <> 'alle' and new.fuer is distinct from public.gruppe_von(auth.uid()) then
    raise exception 'alter_passt_nicht' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists meetups_fuer on public.meetups;
create trigger meetups_fuer before insert on public.meetups for each row execute function public.meetups_fuer();

-- Zusage: nur, wenn die Gruppe passt.
create or replace function public.attendance_alter() returns trigger
language plpgsql security definer set search_path = public as $$
declare f text;
begin
  if not public.von_app() then return new; end if;
  select m.fuer into f from public.meetups m where m.id = new.meetup_id;
  if f is not null and f <> 'alle' and f is distinct from public.gruppe_von(auth.uid()) then
    raise exception 'alter_passt_nicht' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists attendance_alter on public.attendance;
create trigger attendance_alter before insert on public.attendance for each row execute function public.attendance_alter();

-- Für die Regel auf der Tabelle: nur die eigene Gruppe, nie die eines anderen Menschen.
create or replace function public.passt_mir(fuer text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.passt_fuer(fuer, auth.uid())
$$;

-- Direkt aus der Tabelle lesen: Treffen einer anderen Gruppe gibt es dann nicht.
drop policy if exists "alle mit Konto lesen" on public.meetups;
create policy "alle mit Konto lesen" on public.meetups for select to authenticated
  using (host = auth.uid() or public.passt_mir(fuer));

-- Treffen als JSON: mit Gruppe; für eine andere Gruppe ohne Treffpunkt, Weg und Namen.
create or replace function public.treffen_json(ids text[], ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'host', m.host, 'title', m.title, 'short', m.short, 'runde', m.runde, 'start', m.start,
    'duration_min', m.duration_min, 'place', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.place else '' end,
    'region', m.region, 'facts', m.facts, 'capacity', m.capacity, 'cover', m.cover, 'form', m.form,
    'after', m.after, 'way', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.way end, 'sample', m.sample, 'fuer', m.fuer,
    'with', case when m.host = ich or public.passt_fuer(m.fuer, ich) then
      coalesce((select jsonb_agg(a.user_id order by a.created_at) from public.attendance a where a.meetup_id = m.id and not a.missed), '[]'::jsonb)
      else '[]'::jsonb end,
    'missed', case when ich is null then '[]'::jsonb else
      coalesce((select jsonb_agg(a.user_id) from public.attendance a where a.meetup_id = m.id and a.missed and a.user_id = ich), '[]'::jsonb) end)
    order by m.start), '[]'::jsonb)
  from public.meetups m where m.id = any (ids)
$$;

-- Der gemeinsame Teil ist für alle gleich gerechnet. Treffen einer anderen Gruppe verlieren hier, was nur die Gruppe sieht.
create or replace function public.basis_fuer(basis jsonb, ich uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g text := public.gruppe_von(ich);
begin
  if basis is null or not exists (select 1 from jsonb_array_elements(basis->'meetups') m
      where coalesce(m->>'fuer', 'alle') not in ('alle', coalesce(g, '-'))) then
    return basis;
  end if;
  return basis || jsonb_build_object('meetups', (select coalesce(jsonb_agg(
    case when coalesce(m->>'fuer', 'alle') in ('alle', coalesce(g, '-')) then m
    else m || jsonb_build_object('place', '', 'way', null, 'with', '[]'::jsonb) end), '[]'::jsonb)
    from jsonb_array_elements(basis->'meetups') m));
end $$;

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
    'basis', case when stand = basis_at::text then null else public.basis_fuer(basis, ich) end,
    -- Ich selbst immer voll: Die Zahl meiner Folgenden steht nur hier.
    'eigen', eigen || jsonb_build_object('users', public.leute_json(u_ids, false) || public.leute_json(array[ich], true)),
    'mine', jsonb_build_object(
      'profile', (select to_jsonb(p) - 'followers_base' - 'created_at' from public.profiles p where p.id = ich),
      'likes', coalesce((select jsonb_agg(l.reel_id) from public.likes l where l.user_id = ich), '[]'::jsonb),
      'saves', coalesce((select jsonb_agg(s.target) from public.saves s where s.user_id = ich and s.kind = 'reel'), '[]'::jsonb),
      'saved_meetups', coalesce((select jsonb_agg(s.target) from public.saves s where s.user_id = ich and s.kind = 'treffen'), '[]'::jsonb),
      'follows', coalesce((select jsonb_agg(f.followee) from public.follows f where f.follower = ich), '[]'::jsonb),
      'admin', public.is_admin(),
      'alter', public.gruppe_von(ich)));
end $$;

-- Eine Wiederholung eines Beispiel-Treffens behält die Altersgruppe.
create or replace function public.beispiel_pflegen() returns void
language plpgsql security definer set search_path = public as $$
declare
  m record;
  neu_id text;
  neu_start timestamptz;
  fehlt integer;
  r record;
  schritt interval;
begin
  if exists (select 1 from public.stand where key = 'pflege' and at > now() - interval '20 minutes') then return; end if;
  insert into public.stand (key, at) values ('pflege', now()) on conflict (key) do update set at = excluded.at;
  perform set_config('inscunter.pflege', '1', true);

  -- 1. Ein wöchentliches Beispiel-Treffen, das vorbei ist, steht eine Woche später wieder an.
  --    Das vergangene bleibt als Gipfel in den Profilen stehen.
  for m in select * from public.meetups where sample and weekly and start + make_interval(mins => duration_min) < now() loop
    neu_start := m.start;
    while neu_start + make_interval(mins => m.duration_min) < now() loop neu_start := neu_start + interval '7 days'; end loop;
    neu_id := split_part(m.id, '~', 1) || '~' || to_char(neu_start, 'YYMMDD');
    update public.meetups set weekly = false where id = m.id;
    insert into public.meetups (id, host, title, short, runde, start, duration_min, place, region, facts, capacity, cover, form, after, way, fuer, sample, weekly)
    values (neu_id, m.host, m.title, m.short, m.runde, neu_start, m.duration_min, m.place, m.region, m.facts, m.capacity, m.cover, m.form, m.after, m.way, m.fuer, true, true)
    on conflict (id) do nothing;
    insert into public.attendance (meetup_id, user_id, missed)
    select neu_id, a.user_id, false from public.attendance a join public.profiles p on p.id = a.user_id
    where a.meetup_id = m.id and p.sample and not a.missed
    on conflict do nothing;
  end loop;

  -- Alte Beispiel-Treffen, bei denen kein echter Mensch dabei war, räumen sich nach 60 Tagen weg.
  delete from public.meetups mm
  where mm.sample and mm.id like '%~%' and mm.start < now() - interval '60 days'
    and not exists (select 1 from public.attendance a join public.profiles p on p.id = a.user_id where a.meetup_id = mm.id and not p.sample);

  -- 2. Stories: Es sollen etwa zwölf von heute sein. Fehlen welche, rücken die ältesten Beispiel-Stories nach.
  select 12 - count(*) into fehlt from public.stories where at > now() - interval '22 hours';
  if fehlt > 0 then
    for r in select id from public.stories where sample and at <= now() - interval '22 hours' order by at asc limit fehlt loop
      update public.stories set at = now() - (random() * interval '5 hours'), id = split_part(r.id, '~', 1) || '~' || to_char(now(), 'YYMMDDHH24MI') where id = r.id;
    end loop;
  end if;

  -- 3. Beiträge: Ist der jüngste Beispiel-Beitrag älter als drei Stunden, rückt der älteste nach vorn,
  --    mit seinen Beispiel-Kommentaren im selben Abstand.
  if not exists (select 1 from public.reels where sample and taken_at > now() - interval '3 hours') then
    select id, taken_at into r from public.reels where sample order by taken_at asc limit 1;
    if found then
      schritt := (now() - (random() * interval '40 minutes')) - r.taken_at;
      update public.reels set taken_at = taken_at + schritt where id = r.id;
      update public.comments set at = least(at + schritt, now()) where reel_id = r.id and sample;
    end if;
  end if;
  perform set_config('inscunter.pflege', '', true);
end $$;

revoke all on function public.gruppe_von(uuid), public.passt_fuer(text, uuid), public.passt_mir(text), public.meetups_fuer(),
  public.attendance_alter(), public.treffen_json(text[], uuid), public.basis_fuer(jsonb, uuid) from public, anon, authenticated;
-- Die Regel auf der Tabelle ruft das als die angemeldete Person auf.
grant execute on function public.passt_mir(text) to authenticated;
grant execute on function public.welt(text) to anon, authenticated;
