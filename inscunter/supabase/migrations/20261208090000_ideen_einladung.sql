-- «Wer will auch?» in der App: Ideen mit Bild, holen in einem Zug, «ich auch» nur, solange es noch eine Idee ist.

alter table public.ideen add column if not exists cover jsonb;
alter table public.ideen drop constraint if exists ideen_cover_ok;
alter table public.ideen add constraint ideen_cover_ok check (cover is null or public.medium_ok(cover));
alter table public.ideen add column if not exists duration_min integer not null default 120;
alter table public.ideen drop constraint if exists ideen_dauer;
alter table public.ideen add constraint ideen_dauer check (duration_min between 30 and 1440);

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
  insert into public.meetups (id, host, title, short, runde, start, duration_min, place, region, capacity, form, cover)
  values (mid, i.von, i.titel, left(split_part(i.titel, ' ', 1), 40), 'Aus einer Idee', i.start, i.duration_min, i.ort, i.region,
          least(20, greatest(6, n + 4)), i.form, coalesce(i.cover, '{"kind": "photo", "url": "r02.jpg", "credit": "r02"}'::jsonb))
  on conflict (id) do nothing;
  insert into public.attendance (meetup_id, user_id) select mid, i.von on conflict do nothing;
  insert into public.attendance (meetup_id, user_id) select mid, d.user_id from public.ideen_dabei d where d.idee_id = i.id on conflict do nothing;
  update public.ideen set meetup_id = mid where id = i.id;
  perform set_config('inscunter.pflege', '', true);
  return new;
end $$;

-- «Ich auch» geht nur bei einer Idee, die noch kommt und noch kein Treffen ist, und nicht bei jemandem, der mich sperrt.
create or replace function public.ideen_dabei_pruefen() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  i public.ideen%rowtype;
begin
  if not public.von_app() then return new; end if;
  new.user_id := auth.uid();
  new.at := now();
  select * into i from public.ideen where id = new.idee_id;
  if i.id is null or i.meetup_id is not null or i.start < now() then raise exception 'vorbei' using errcode = 'P0001'; end if;
  if public.gesperrt(new.user_id, i.von) then raise exception 'weg' using errcode = 'P0001'; end if;
  return new;
end $$;
drop trigger if exists ideen_dabei_pruefen on public.ideen_dabei;
create trigger ideen_dabei_pruefen before insert on public.ideen_dabei for each row execute function public.ideen_dabei_pruefen();

create or replace function public.ideen_json(ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', i.id, 'von', i.von, 'titel', i.titel, 'start', i.start, 'ort', case when ich is null then '' else i.ort end,
    'region', i.region, 'form', i.form, 'at', i.at, 'cover', i.cover, 'duration_min', i.duration_min,
    'dabei', coalesce((select jsonb_agg(d.user_id order by d.at) from public.ideen_dabei d where d.idee_id = i.id), '[]'::jsonb))
    order by i.start), '[]'::jsonb)
  from (select * from public.ideen x where x.start > now() and x.meetup_id is null
        and (ich is null or not public.gesperrt(ich, x.von)) order by x.start limit 100) i
$$;

-- Alle kommenden Ideen mit den Menschen dazu. Ein Gast sieht sie ohne genauen Ort.
create or replace function public.ideen_holen() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  liste jsonb := public.ideen_json(auth.uid());
  ids uuid[];
begin
  select coalesce(array_agg(distinct u), '{}') into ids from (
    select (x->>'von')::uuid u from jsonb_array_elements(liste) x
    union select (d #>> '{}')::uuid from jsonb_array_elements(liste) x, jsonb_array_elements(x->'dabei') d) z;
  return jsonb_build_object('ideen', liste, 'users', public.leute_json(ids, false));
end $$;

revoke all on function public.ideen_holen(), public.ideen_dabei_pruefen(), public.ideen_json(uuid) from public;
grant execute on function public.ideen_holen() to anon, authenticated;
