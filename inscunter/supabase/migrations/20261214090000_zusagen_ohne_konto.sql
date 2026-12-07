-- Zusagen ohne Konto: Bei «Nur deine Leute» sagt ein Freund mit dem Link und seinem Vornamen zu.
-- Befund Runde 4 (simuliert): Der häufigste Einwand gegen das private Abmachen war, dass Freunde zuerst ein Konto brauchen.
-- Der Link ist schon der Schlüssel zum Treffen. Wer zusagt, bekommt einen zweiten Schlüssel, den nur sein Gerät kennt:
-- Damit sieht er den Treffpunkt und kann wieder absagen. Gespeichert wird nur dessen Prüfsumme.

create table if not exists public.link_zusagen (
  id uuid primary key default gen_random_uuid(),
  meetup_id text not null references public.meetups (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  schluessel text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists link_zusagen_treffen on public.link_zusagen (meetup_id);
alter table public.link_zusagen enable row level security;
-- Keine Regel: Niemand liest die Tabelle direkt. Die Namen gehen nur über die Treffen-Abfragen hinaus.
revoke all on public.link_zusagen from public, anon, authenticated;

create or replace function public.gaeste_zahl(mid text) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.link_zusagen z where z.meetup_id = mid
$$;

-- Wer über den Link zugesagt hat, belegt einen Platz wie alle anderen.
create or replace function public.attendance_pruefen() returns trigger
language plpgsql security definer set search_path = public as $$
declare m public.meetups%rowtype;
begin
  if not public.von_app() then return new; end if;
  new.user_id := auth.uid();
  new.missed := false;
  new.created_at := now();
  -- Die Zeile des Treffens sperren: So nehmen zwei Zusagen nie denselben letzten Platz.
  select * into m from public.meetups where id = new.meetup_id for update;
  if not found then raise exception 'weg' using errcode = 'P0001'; end if;
  if m.start + make_interval(mins => m.duration_min) < now() then raise exception 'vorbei' using errcode = 'P0001'; end if;
  if (select count(*) from public.attendance a where a.meetup_id = new.meetup_id and not a.missed and a.user_id <> new.user_id)
     + public.gaeste_zahl(new.meetup_id) >= m.capacity then
    raise exception 'voll' using errcode = 'P0001';
  end if;
  return new;
end $$;

-- Zusagen mit dem Link: nur bei «Nur deine Leute», nur vor dem Ende, nur solange Platz ist.
create or replace function public.zusagen_mit_link(mid text, vorname text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  m public.meetups%rowtype;
  n text := btrim(regexp_replace(coalesce(vorname, ''), '\s+', ' ', 'g'));
  s text;
begin
  if char_length(n) < 1 or char_length(n) > 30 then raise exception 'name' using errcode = 'P0001'; end if;
  select * into m from public.meetups where id = mid for update;
  if not found or not m.privat then raise exception 'weg' using errcode = 'P0001'; end if;
  if m.start + make_interval(mins => m.duration_min) < now() then raise exception 'vorbei' using errcode = 'P0001'; end if;
  if (select count(*) from public.attendance a where a.meetup_id = mid and not a.missed) + public.gaeste_zahl(mid) >= m.capacity then
    raise exception 'voll' using errcode = 'P0001';
  end if;
  s := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.link_zusagen (meetup_id, name, schluessel) values (mid, n, encode(extensions.digest(s, 'sha256'), 'hex'));
  if m.host is not null and not m.sample then
    perform public.rufen(array[m.host], n || ' kommt mit', m.title || ' · ' || public.rufe_wann(m.start), '#treffen-' || m.id);
  end if;
  return jsonb_build_object('schluessel', s, 'name', n);
end $$;

create or replace function public.absagen_mit_link(mid text, schluessel text) returns boolean
language plpgsql volatile security definer set search_path = public as $$
begin
  delete from public.link_zusagen z where z.meetup_id = mid and z.schluessel = encode(extensions.digest(coalesce(absagen_mit_link.schluessel, ''), 'sha256'), 'hex');
  return found;
end $$;

-- Die Namen derer, die über den Link zugesagt haben: nur bei «Nur deine Leute», nur für alle, die das Treffen sehen.
create or replace function public.treffen_json_alle(ids text[], ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'host', m.host, 'title', m.title, 'short', m.short, 'runde', m.runde, 'start', m.start,
    'duration_min', m.duration_min, 'place', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.place else '' end,
    'region', m.region, 'facts', m.facts, 'capacity', m.capacity, 'cover', m.cover, 'form', m.form,
    'after', m.after, 'way', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.way end, 'sample', m.sample, 'fuer', m.fuer,
    'privat', m.privat,
    'gaeste', case when m.privat then
      coalesce((select jsonb_agg(z.name order by z.created_at) from public.link_zusagen z where z.meetup_id = m.id), '[]'::jsonb)
      else '[]'::jsonb end,
    'with', case when m.host = ich or public.passt_fuer(m.fuer, ich) then
      coalesce((select jsonb_agg(a.user_id order by a.created_at) from public.attendance a where a.meetup_id = m.id and not a.missed), '[]'::jsonb)
      else '[]'::jsonb end,
    'missed', case when ich is null then '[]'::jsonb else
      coalesce((select jsonb_agg(a.user_id) from public.attendance a where a.meetup_id = m.id and a.missed and a.user_id = ich), '[]'::jsonb) end)
    order by m.start), '[]'::jsonb)
  from public.meetups m where m.id = any (ids)
$$;

-- Der Link: Ohne Konto ohne genauen Ort. Wer über den Link zugesagt hat, zeigt seinen Schlüssel und sieht den Treffpunkt.
drop function if exists public.treffen_holen(text);
create or replace function public.treffen_holen(m text, schluessel text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  t jsonb := public.treffen_json_alle(array[m], ich);
  gast_dabei boolean := schluessel is not null and exists (
    select 1 from public.link_zusagen z where z.meetup_id = treffen_holen.m and z.schluessel = encode(extensions.digest(treffen_holen.schluessel, 'sha256'), 'hex'));
begin
  if ich is null and not gast_dabei then
    t := coalesce((select jsonb_agg(x || jsonb_build_object('place', '', 'way', null)) from jsonb_array_elements(t) x), '[]'::jsonb);
  end if;
  if ich is null and gast_dabei then
    t := coalesce((select jsonb_agg(x || jsonb_build_object('ich_dabei', true)) from jsonb_array_elements(t) x), '[]'::jsonb);
  end if;
  return jsonb_build_object('meetups', t, 'users', public.leute_json(public.vorkommende(jsonb_build_object('meetups', t)), false));
end $$;

revoke all on function public.gaeste_zahl(text), public.treffen_json_alle(text[], uuid) from public, anon, authenticated;
revoke all on function public.zusagen_mit_link(text, text), public.absagen_mit_link(text, text), public.treffen_holen(text, text) from public;
grant execute on function public.zusagen_mit_link(text, text), public.absagen_mit_link(text, text), public.treffen_holen(text, text) to anon, authenticated;
