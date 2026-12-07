-- «Zuerst deine Leute» (Runde 3, Dezember 2026, simuliert): 46 von 100 wollten nur mit Kolleginnen und Kollegen hin,
-- die häufigsten Einwände waren «nur Beispiele» und «niemand in meiner Nähe». Darum gibt es private Treffen:
-- Sichtbar sind sie für die Person, die einlädt, für alle, die zugesagt haben, und für alle, die den Link öffnen.
-- Sie stehen nie im gemeinsamen Teil, nie in der Woche anderer und nie auf einem Steckbrief für Fremde.

alter table public.meetups add column if not exists privat boolean not null default false;

-- Der Link ist der Schlüssel: Eine private Kennung ist so lang, dass niemand sie errät.
create or replace function public.meetups_privat() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.privat and length(new.id) < 30 then
    raise exception 'privat_kurz';
  end if;
  return new;
end $$;
drop trigger if exists meetups_privat on public.meetups;
create trigger meetups_privat before insert or update of privat, id on public.meetups for each row execute function public.meetups_privat();

-- Darf «ich» dieses Treffen sehen, ohne den Link? Öffentlich: ja. Privat: nur wer einlädt oder dabei ist.
create or replace function public.treffen_sichtbar(mid text, ich uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (not m.privat) or (ich is not null and (m.host = ich
      or exists (select 1 from public.attendance a where a.meetup_id = m.id and a.user_id = ich)))
    from public.meetups m where m.id = mid), false)
$$;

-- Für die Richtlinien: immer nur für mich selbst, nie für jemand anderen abfragbar.
create or replace function public.ich_sehe_treffen(mid text) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and public.treffen_sichtbar(mid, auth.uid())
$$;

-- Alle Felder eines Treffens, ohne Prüfung, ob es privat ist. Nur für den Link (treffen_holen) und für treffen_json.
create or replace function public.treffen_json_alle(ids text[], ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'host', m.host, 'title', m.title, 'short', m.short, 'runde', m.runde, 'start', m.start,
    'duration_min', m.duration_min, 'place', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.place else '' end,
    'region', m.region, 'facts', m.facts, 'capacity', m.capacity, 'cover', m.cover, 'form', m.form,
    'after', m.after, 'way', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.way end, 'sample', m.sample, 'fuer', m.fuer,
    'privat', m.privat,
    'with', case when m.host = ich or public.passt_fuer(m.fuer, ich) then
      coalesce((select jsonb_agg(a.user_id order by a.created_at) from public.attendance a where a.meetup_id = m.id and not a.missed), '[]'::jsonb)
      else '[]'::jsonb end,
    'missed', case when ich is null then '[]'::jsonb else
      coalesce((select jsonb_agg(a.user_id) from public.attendance a where a.meetup_id = m.id and a.missed and a.user_id = ich), '[]'::jsonb) end)
    order by m.start), '[]'::jsonb)
  from public.meetups m where m.id = any (ids)
$$;

-- Überall sonst (gemeinsamer Teil, eigener Teil, Steckbrief) nur, was «ich» ohne Link sehen darf.
create or replace function public.treffen_json(ids text[], ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select public.treffen_json_alle(coalesce(array(
    select m.id from public.meetups m where m.id = any (ids) and public.treffen_sichtbar(m.id, ich)), '{}'), ich)
$$;

-- Der Link: Wer ihn hat, sieht das Treffen, auch ein privates. Ohne Konto ohne genauen Ort.
create or replace function public.treffen_holen(m text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  t jsonb := public.treffen_json_alle(array[m], ich);
begin
  if ich is null then
    t := coalesce((select jsonb_agg(x || jsonb_build_object('place', '', 'way', null)) from jsonb_array_elements(t) x), '[]'::jsonb);
  end if;
  return jsonb_build_object('meetups', t, 'users', public.leute_json(public.vorkommende(jsonb_build_object('meetups', t)), false));
end $$;

-- Die Tabellen selbst: Private Treffen und wer dort zusagt, sieht nur, wer drin ist.
drop policy if exists "alle mit Konto lesen" on public.meetups;
create policy "alle mit Konto lesen" on public.meetups for select to authenticated
  using ((host = auth.uid() or public.passt_mir(fuer)) and (not privat or public.ich_sehe_treffen(id)));
drop policy if exists "alle mit Konto lesen" on public.attendance;
create policy "alle mit Konto lesen" on public.attendance for select to authenticated
  using (user_id = auth.uid() or public.ich_sehe_treffen(meetup_id));

revoke all on function public.meetups_privat(), public.treffen_sichtbar(text, uuid), public.treffen_json_alle(text[], uuid),
  public.ich_sehe_treffen(text) from public, anon, authenticated;
grant execute on function public.ich_sehe_treffen(text) to authenticated;
grant execute on function public.treffen_holen(text) to anon, authenticated;
