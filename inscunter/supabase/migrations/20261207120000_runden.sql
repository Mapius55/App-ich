-- inscunter: Was aus einem Treffen eine Runde macht.
--   Nachrichten: in der Runde eines Treffens (wer zugesagt hat, ist drin) und zu zweit.
--     Zu zweit schreiben darf, wer schon mit jemandem in einer Runde war oder wem beide folgen. Sonst niemand.
--     Ende-zu-Ende verschlüsselt: Der Server sieht nur, wer wem wann schreibt, nie was.
--     Jedes Konto hat ein Schlüsselpaar (X-Wing: X25519 und ML-KEM-768). Der geheime Teil liegt hier nur
--     verschlüsselt, mit einem Schlüssel, den das Gerät aus dem Passwort ableitet und den der Server nie sieht.
--   Album: Alle, die dabei waren, legen ihre Fotos und Videos zusammen. 24 Stunden nach dem Treffen
--     sehen sie nur sie; danach alle mit Konto.
--   Ideen («Wer will auch?»): Sagen drei Leute zu, wird ein Treffen daraus.
--   Bestätigt: Wer dabei war, bestätigt die anderen. Das Profil zeigt, wie viele es sind.
--   Sperren: Wer gesperrt ist, schreibt einem nicht mehr und taucht nicht mehr auf.

-- ---------- Wer gehört zu einer Runde ----------

create or replace function public.in_runde(m text, u uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select u is not null and (
    exists (select 1 from public.attendance a where a.meetup_id = m and a.user_id = u and not a.missed)
    or exists (select 1 from public.meetups t where t.id = m and t.host = u))
$$;

create table public.sperren (
  wer uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  wen uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (wer, wen),
  constraint sperren_nicht_selbst check (wer <> wen)
);
create index sperren_wen_idx on public.sperren (wen);

create or replace function public.gesperrt(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sperren s where (s.wer = a and s.wen = b) or (s.wer = b and s.wen = a))
$$;

-- ---------- Nachrichten ----------

create table public.chat_schluessel (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  pk text not null,
  -- Der geheime Schlüssel, verschlüsselt auf dem Gerät. null: Das Konto hat kein Passwort (es gibt kein Backup).
  box text,
  at timestamptz not null default now(),
  -- Längen ausserhalb des Musters: Postgres zählt in Mustern höchstens bis 255.
  constraint chat_schluessel_pk_form check (pk ~ '^[A-Za-z0-9_-]+$' and char_length(pk) between 100 and 2000),
  constraint chat_schluessel_box_form check (box is null or (box ~ '^[A-Za-z0-9_-]+$' and char_length(box) between 40 and 4000))
);

-- `inhalt`: { v, iv, c, u: [{ an, e, i, k }] } – der verschlüsselte Text und für jeden Menschen sein Umschlag.
create table public.nachrichten (
  id text primary key,
  meetup_id text references public.meetups (id) on delete cascade on update cascade,
  an uuid references public.profiles (id) on delete cascade,
  von uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  inhalt jsonb not null,
  at timestamptz not null default now(),
  constraint nachrichten_id_form check (id ~ '^[A-Za-z0-9_-]{3,60}$'),
  constraint nachrichten_ziel check ((meetup_id is null) <> (an is null)),
  constraint nachrichten_inhalt_form check (jsonb_typeof(inhalt) = 'object' and jsonb_typeof(inhalt->'u') = 'array' and octet_length(inhalt::text) <= 120000),
  constraint nachrichten_nicht_selbst check (an is null or an <> von)
);
create index nachrichten_treffen_idx on public.nachrichten (meetup_id, at desc) where meetup_id is not null;
create index nachrichten_an_idx on public.nachrichten (an, at desc) where an is not null;
create index nachrichten_von_idx on public.nachrichten (von, at desc);

-- Zu zweit: nach einer gemeinsamen Runde, wenn beide einander folgen, oder als Antwort.
create or replace function public.darf_direkt(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null and a <> b and not public.gesperrt(a, b) and (
    exists (select 1 from public.attendance x join public.attendance y on y.meetup_id = x.meetup_id
            where x.user_id = a and y.user_id = b and not x.missed and not y.missed)
    or (exists (select 1 from public.follows f where f.follower = a and f.followee = b)
        and exists (select 1 from public.follows f where f.follower = b and f.followee = a))
    or exists (select 1 from public.nachrichten n where n.von = b and n.an = a))
$$;

-- Wie weit jemand ein Gespräch gelesen hat. Schlüssel: «t:<Treffen>» oder «d:<Mensch>».
create table public.gelesen (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  schluessel text not null,
  at timestamptz not null default now(),
  primary key (user_id, schluessel),
  constraint gelesen_form check (schluessel ~ '^(t|d):[A-Za-z0-9_~-]{3,80}$')
);

create or replace function public.nachrichten_stempel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.von := auth.uid();
  new.at := now();
  if (select count(*) from public.nachrichten n where n.von = new.von and n.at > now() - interval '1 hour') >= 300 then
    raise exception 'zu_viel' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger nachrichten_stempel before insert on public.nachrichten for each row execute function public.nachrichten_stempel();

-- ---------- Album ----------

create table public.album (
  id text primary key,
  meetup_id text not null references public.meetups (id) on delete cascade on update cascade,
  von uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  medium jsonb not null,
  at timestamptz not null default now(),
  constraint album_id_form check (id ~ '^[A-Za-z0-9_-]{3,60}$'),
  constraint album_medium_ok check (jsonb_typeof(medium) = 'object' and public.medium_ok(medium))
);
create index album_treffen_idx on public.album (meetup_id, at);
create index album_von_idx on public.album (von);

-- Ab wann alle mit Konto das Album sehen: 24 Stunden nach dem Ende.
create or replace function public.album_offen(m text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.meetups t where t.id = m and t.start + make_interval(mins => t.duration_min) + interval '24 hours' < now())
$$;

create or replace function public.album_stempel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.von := auth.uid();
  new.at := now();
  if not exists (select 1 from public.meetups t where t.id = new.meetup_id and t.start < now() + interval '1 hour') then
    raise exception 'zeit' using errcode = 'P0001';
  end if;
  if (select count(*) from public.album a where a.meetup_id = new.meetup_id and a.von = new.von) >= 200 then
    raise exception 'zu_viel' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger album_stempel before insert on public.album for each row execute function public.album_stempel();

-- ---------- Ideen: «Wer will auch?» ----------

create table public.ideen (
  id text primary key,
  von uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  titel text not null,
  start timestamptz not null,
  ort text not null default '',
  region text not null default '',
  form text not null default 'g',
  at timestamptz not null default now(),
  meetup_id text references public.meetups (id) on delete set null,
  constraint ideen_id_form check (id ~ '^[A-Za-z0-9_-]{3,60}$'),
  constraint ideen_titel_len check (char_length(titel) between 1 and 60),
  constraint ideen_text_len check (char_length(ort) <= 80 and char_length(region) <= 40),
  constraint ideen_form check (form in ('g', 'w', 'd', 'h', 'ski'))
);
create index ideen_start_idx on public.ideen (start);

create table public.ideen_dabei (
  idee_id text not null references public.ideen (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (idee_id, user_id)
);
create index ideen_dabei_user_idx on public.ideen_dabei (user_id);

-- Ab drei Leuten (wer die Idee hatte und zwei, die «ich auch» sagen) wird ein Treffen daraus.
create or replace function public.ideen_reif() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  i public.ideen%rowtype;
  n integer;
  mid text;
begin
  select * into i from public.ideen where id = new.idee_id for update;
  if i.meetup_id is not null or i.start < now() then return new; end if;
  select count(*) into n from public.ideen_dabei d where d.idee_id = i.id and d.user_id <> i.von;
  if n < 2 then return new; end if;
  mid := 'idee-' || i.id;
  -- Das Treffen legt der Server an, nicht die App: Die Auslöser für Eingaben aus der App bleiben dafür still.
  perform set_config('inscunter.pflege', '1', true);
  insert into public.meetups (id, host, title, short, runde, start, place, region, capacity, form)
  values (mid, i.von, i.titel, split_part(i.titel, ' ', 1), 'Idee', i.start, i.ort, i.region, least(20, greatest(6, n + 4)), i.form)
  on conflict (id) do nothing;
  insert into public.attendance (meetup_id, user_id) select mid, i.von on conflict do nothing;
  insert into public.attendance (meetup_id, user_id) select mid, d.user_id from public.ideen_dabei d where d.idee_id = i.id on conflict do nothing;
  update public.ideen set meetup_id = mid where id = i.id;
  perform set_config('inscunter.pflege', '', true);
  return new;
end $$;
create trigger ideen_reif after insert on public.ideen_dabei for each row execute function public.ideen_reif();

create or replace function public.ideen_stempel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.von := auth.uid();
  new.at := now();
  new.meetup_id := null;
  new.titel := btrim(new.titel);
  if new.start < now() or new.start > now() + interval '60 days' then raise exception 'zeit' using errcode = 'P0001'; end if;
  if (select count(*) from public.ideen x where x.von = new.von and x.at > now() - interval '1 day') >= 10 then
    raise exception 'zu_viel' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger ideen_stempel before insert on public.ideen for each row execute function public.ideen_stempel();

-- ---------- Bestätigt: «war dabei» ----------

create table public.bestaetigt (
  meetup_id text not null references public.meetups (id) on delete cascade on update cascade,
  von uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  fuer uuid not null references public.profiles (id) on delete cascade,
  at timestamptz not null default now(),
  primary key (meetup_id, von, fuer),
  constraint bestaetigt_nicht_selbst check (von <> fuer)
);
create index bestaetigt_fuer_idx on public.bestaetigt (fuer);

create or replace function public.bestaetigt_pruefen() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.von := auth.uid();
  new.at := now();
  if not (public.in_runde(new.meetup_id, new.von) and public.in_runde(new.meetup_id, new.fuer)) then
    raise exception 'weg' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.meetups t where t.id = new.meetup_id and t.start < now()) then
    raise exception 'zeit' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger bestaetigt_pruefen before insert on public.bestaetigt for each row execute function public.bestaetigt_pruefen();

-- ---------- Rechte ----------

revoke all on public.chat_schluessel, public.sperren, public.nachrichten, public.gelesen, public.album, public.ideen, public.ideen_dabei, public.bestaetigt from anon, authenticated;
grant select, insert, update on public.chat_schluessel to authenticated;
grant select, insert, delete on public.sperren, public.nachrichten, public.album, public.ideen, public.ideen_dabei, public.bestaetigt to authenticated;
grant select on public.gelesen to authenticated;

alter table public.chat_schluessel enable row level security;
alter table public.sperren enable row level security;
alter table public.nachrichten enable row level security;
alter table public.gelesen enable row level security;
alter table public.album enable row level security;
alter table public.ideen enable row level security;
alter table public.ideen_dabei enable row level security;
alter table public.bestaetigt enable row level security;

-- Öffentliche Schlüssel liest jeder mit Konto über schluessel_fuer(); die eigene Zeile (mit Box) nur man selbst.
create policy "eigener Schlüssel" on public.chat_schluessel for select to authenticated using (user_id = auth.uid());
create policy "Schlüssel anlegen" on public.chat_schluessel for insert to authenticated with check (user_id = auth.uid());
create policy "Schlüssel ersetzen" on public.chat_schluessel for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "eigene Sperren" on public.sperren for select to authenticated using (wer = auth.uid());
create policy "sperren" on public.sperren for insert to authenticated with check (wer = auth.uid());
create policy "entsperren" on public.sperren for delete to authenticated using (wer = auth.uid());

create policy "lesen, was an mich geht" on public.nachrichten for select to authenticated using (
  von = auth.uid() or an = auth.uid() or (meetup_id is not null and public.in_runde(meetup_id, auth.uid())));
create policy "schreiben, wo ich darf" on public.nachrichten for insert to authenticated with check (
  von = auth.uid() and (
    (meetup_id is not null and public.in_runde(meetup_id, auth.uid()))
    or (an is not null and public.darf_direkt(auth.uid(), an))));
create policy "Eigenes entfernen" on public.nachrichten for delete to authenticated using (von = auth.uid());

create policy "eigenes Gelesen" on public.gelesen for select to authenticated using (user_id = auth.uid());

create policy "Album sehen" on public.album for select to authenticated using (public.in_runde(meetup_id, auth.uid()) or public.album_offen(meetup_id));
create policy "ins Album legen" on public.album for insert to authenticated with check (von = auth.uid() and public.in_runde(meetup_id, auth.uid()));
create policy "aus dem Album nehmen" on public.album for delete to authenticated using (
  von = auth.uid() or exists (select 1 from public.meetups t where t.id = meetup_id and t.host = auth.uid()) or public.is_admin());

create policy "alle mit Konto lesen" on public.ideen for select to authenticated using (true);
create policy "Idee zeigen" on public.ideen for insert to authenticated with check (von = auth.uid());
create policy "eigene Idee entfernen" on public.ideen for delete to authenticated using (von = auth.uid() or public.is_admin());
create policy "alle mit Konto lesen" on public.ideen_dabei for select to authenticated using (true);
create policy "ich auch" on public.ideen_dabei for insert to authenticated with check (user_id = auth.uid());
create policy "doch nicht" on public.ideen_dabei for delete to authenticated using (user_id = auth.uid());

create policy "eigene Bestätigungen" on public.bestaetigt for select to authenticated using (von = auth.uid());
create policy "bestätigen" on public.bestaetigt for insert to authenticated with check (von = auth.uid());
create policy "zurücknehmen" on public.bestaetigt for delete to authenticated using (von = auth.uid());

-- Neue Nachrichten kommen sofort an (Supabase Realtime prüft dabei dieselben Regeln).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.nachrichten;
  end if;
end $$;

-- ---------- Abfragen ----------

-- Von jedem Umschlag nur meiner: Die anderen braucht mein Gerät nicht.
create or replace function public.fuer_mich(inhalt jsonb, ich uuid) returns jsonb
language sql immutable as $$
  select inhalt - 'u' || jsonb_build_object('u', coalesce((select jsonb_agg(e) from jsonb_array_elements(inhalt->'u') e where e->>'an' = ich::text), '[]'::jsonb))
$$;

-- Die öffentlichen Schlüssel aller, die ein Gespräch lesen dürfen, mich eingeschlossen.
create or replace function public.schluessel_fuer(schluessel text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  art text := split_part(schluessel, ':', 1);
  ziel text := substr(schluessel, 3);
  wer uuid[];
begin
  if ich is null then raise exception 'ohne_konto' using errcode = 'P0001'; end if;
  if art = 't' and public.in_runde(ziel, ich) then
    select array_agg(distinct u) into wer from (
      select a.user_id u from public.attendance a where a.meetup_id = ziel and not a.missed
      union all select m.host from public.meetups m where m.id = ziel) x;
  elsif art = 'd' and public.darf_direkt(ich, ziel::uuid) then
    wer := array[ich, ziel::uuid];
  else
    raise exception 'weg' using errcode = 'P0001';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('an', k.user_id, 'pk', k.pk)) from public.chat_schluessel k where k.user_id = any (wer)), '[]'::jsonb);
end $$;

-- Meine Gespräche, das neueste zuerst: Runden (kommende und die der letzten 60 Tage) und Zweiergespräche.
create or replace function public.gespraeche() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  liste jsonb;
begin
  if ich is null then raise exception 'ohne_konto' using errcode = 'P0001'; end if;
  with
  runden as (
    select m.id, m.title, m.start from public.meetups m
    where public.in_runde(m.id, ich) and m.start > now() - interval '60 days'
    order by m.start desc limit 100),
  partner as (
    select distinct on (p) p, at from (
      select case when n.von = ich then n.an else n.von end p, n.at from public.nachrichten n
      where n.an is not null and (n.von = ich or n.an = ich)
      order by n.at desc limit 2000) x
    where not public.gesperrt(ich, p)
    order by p, at desc),
  alle as (
    select 't:' || r.id schluessel, 'treffen' art, r.id meetup_id, null::uuid partner, r.title titel, r.start,
      (select to_jsonb(x) from (select n.id, n.von, public.fuer_mich(n.inhalt, ich) inhalt, n.at from public.nachrichten n
        where n.meetup_id = r.id order by n.at desc limit 1) x) letzte,
      (select count(*) from public.nachrichten n where n.meetup_id = r.id and n.von <> ich
        and n.at > coalesce((select g.at from public.gelesen g where g.user_id = ich and g.schluessel = 't:' || r.id), '-infinity')) ungelesen
    from runden r
    union all
    select 'd:' || p.p, 'direkt', null, p.p, null, null,
      (select to_jsonb(x) from (select n.id, n.von, public.fuer_mich(n.inhalt, ich) inhalt, n.at from public.nachrichten n
        where n.an is not null and ((n.von = ich and n.an = p.p) or (n.von = p.p and n.an = ich)) order by n.at desc limit 1) x),
      (select count(*) from public.nachrichten n where n.von = p.p and n.an = ich
        and n.at > coalesce((select g.at from public.gelesen g where g.user_id = ich and g.schluessel = 'd:' || p.p), '-infinity'))
    from partner p)
  select coalesce(jsonb_agg(to_jsonb(a) order by coalesce((a.letzte->>'at')::timestamptz, a.start) desc), '[]'::jsonb) into liste from alle a;
  return jsonb_build_object('gespraeche', liste,
    'users', public.leute_json(coalesce((select array_agg(distinct (x->>'partner')::uuid) from jsonb_array_elements(liste) x where x->>'partner' is not null), '{}'), false));
end $$;

-- Die letzten fünfzig Nachrichten eines Gesprächs (vor `vor`), älteste zuerst. Liest es zugleich als gelesen.
create or replace function public.nachrichten_holen(schluessel text, vor timestamptz default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  art text := split_part(schluessel, ':', 1);
  ziel text := substr(schluessel, 3);
  liste jsonb;
  darf boolean;
begin
  if ich is null then raise exception 'ohne_konto' using errcode = 'P0001'; end if;
  if art = 't' then
    if not public.in_runde(ziel, ich) then raise exception 'weg' using errcode = 'P0001'; end if;
    select coalesce(jsonb_agg(to_jsonb(x) order by x.at asc), '[]'::jsonb) into liste from (
      select n.id, n.meetup_id, n.an, n.von, public.fuer_mich(n.inhalt, ich) inhalt, n.at from public.nachrichten n
      where n.meetup_id = ziel and (vor is null or n.at < vor) order by n.at desc limit 50) x;
    darf := true;
  elsif art = 'd' then
    select coalesce(jsonb_agg(to_jsonb(x) order by x.at asc), '[]'::jsonb) into liste from (
      select n.id, n.meetup_id, n.an, n.von, public.fuer_mich(n.inhalt, ich) inhalt, n.at from public.nachrichten n
      where n.an is not null and ((n.von = ich and n.an = ziel::uuid) or (n.von = ziel::uuid and n.an = ich))
        and (vor is null or n.at < vor) order by n.at desc limit 50) x;
    darf := public.darf_direkt(ich, ziel::uuid);
  else
    raise exception 'weg' using errcode = 'P0001';
  end if;
  if vor is null then
    insert into public.gelesen as g (user_id, schluessel, at) values (ich, nachrichten_holen.schluessel, now())
    on conflict on constraint gelesen_pkey do update set at = excluded.at;
  end if;
  return jsonb_build_object('nachrichten', liste, 'darf', darf,
    'users', public.leute_json(coalesce((select array_agg(distinct (x->>'von')::uuid) from jsonb_array_elements(liste) x), '{}')
      || case when art = 'd' then array[ziel::uuid] else '{}'::uuid[] end, false));
end $$;

create or replace function public.gelesen_setzen(schluessel text) returns void
language sql security definer set search_path = public as $$
  insert into public.gelesen (user_id, schluessel, at) values (auth.uid(), gelesen_setzen.schluessel, now())
  on conflict on constraint gelesen_pkey do update set at = excluded.at
$$;

-- Das Album eines Treffens. `offen`: Alle sehen es schon. `drin`: Ich darf etwas dazulegen.
create or replace function public.album_holen(m text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  drin boolean := public.in_runde(m, ich);
  offen boolean := public.album_offen(m);
  liste jsonb;
begin
  if ich is null then raise exception 'ohne_konto' using errcode = 'P0001'; end if;
  if not (drin or offen) then
    return jsonb_build_object('album', '[]'::jsonb, 'offen', false, 'drin', false, 'zahl',
      (select count(*) from public.album a where a.meetup_id = m), 'users', '[]'::jsonb);
  end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.at asc), '[]'::jsonb) into liste from (
    select a.id, a.meetup_id, a.von, a.medium, a.at from public.album a where a.meetup_id = m order by a.at limit 500) x;
  return jsonb_build_object('album', liste, 'offen', offen, 'drin', drin, 'zahl', jsonb_array_length(liste),
    'users', public.leute_json(coalesce((select array_agg(distinct (x->>'von')::uuid) from jsonb_array_elements(liste) x), '{}'), false));
end $$;

-- Ein Treffen über einen Einladungslink, auch ohne Konto (dann ohne genauen Treffpunkt).
create or replace function public.treffen_holen(m text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  t jsonb := public.treffen_json(array[m], ich);
begin
  if ich is null then
    t := coalesce((select jsonb_agg(x || jsonb_build_object('place', '', 'way', null)) from jsonb_array_elements(t) x), '[]'::jsonb);
  end if;
  return jsonb_build_object('meetups', t, 'users', public.leute_json(public.vorkommende(jsonb_build_object('meetups', t)), false));
end $$;

-- Wie viele Menschen bestätigt haben, dass jemand dabei war.
create or replace function public.bestaetigt_zahl(wer uuid) returns integer
language sql stable security definer set search_path = public as $$
  select count(distinct von)::integer from public.bestaetigt where fuer = wer
$$;

-- Kommende Ideen, die noch kein Treffen sind, mit denen, die «ich auch» gesagt haben.
create or replace function public.ideen_json(ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'von', i.von, 'titel', i.titel, 'start', i.start, 'ort', case when ich is null then '' else i.ort end,
    'region', i.region, 'form', i.form, 'at', i.at,
    'dabei', coalesce((select jsonb_agg(d.user_id order by d.at) from public.ideen_dabei d where d.idee_id = i.id), '[]'::jsonb))
    order by i.start), '[]'::jsonb)
  from (select * from public.ideen x where x.start > now() and x.meetup_id is null
        and (ich is null or not public.gesperrt(ich, x.von)) order by x.start limit 100) i
$$;

revoke all on function public.in_runde(text, uuid), public.gesperrt(uuid, uuid), public.darf_direkt(uuid, uuid),
  public.album_offen(text), public.ideen_json(uuid), public.nachrichten_stempel(), public.album_stempel(),
  public.ideen_reif(), public.ideen_stempel(), public.bestaetigt_pruefen(),
  public.gespraeche(), public.nachrichten_holen(text, timestamptz), public.schluessel_fuer(text), public.gelesen_setzen(text),
  public.album_holen(text), public.treffen_holen(text), public.bestaetigt_zahl(uuid) from public;
-- Die Regeln (Policies) rufen diese als die angemeldete Person auf.
grant execute on function public.in_runde(text, uuid), public.darf_direkt(uuid, uuid), public.album_offen(text), public.gesperrt(uuid, uuid) to authenticated;
grant execute on function public.gespraeche(), public.nachrichten_holen(text, timestamptz), public.gelesen_setzen(text), public.schluessel_fuer(text),
  public.album_holen(text), public.bestaetigt_zahl(uuid) to authenticated;
grant execute on function public.treffen_holen(text) to anon, authenticated;
