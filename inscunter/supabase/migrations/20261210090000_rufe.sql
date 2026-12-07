-- Rufe aufs Telefon (Web Push), damit niemand ein Treffen vergisst (Befund Runde 1: «keine Push», 30 von 100).
-- Was gerufen wird: eine Stunde vor einem Treffen; wenn jemand zu deinem Treffen mitkommt; wenn dir jemand schreibt.
-- Der Inhalt einer Nachricht ist Ende-zu-Ende verschlüsselt: Der Ruf sagt nur, von wem, nie was.
--
-- Weg: Ein Auslöser in der Datenbank ruft die Funktion «rufe» (Supabase Edge Function) über pg_net.
-- Die Funktion kennt den geheimen VAPID-Schlüssel und schickt den Ruf an den Push-Dienst des Browsers.
-- Zwischen Datenbank und Funktion gilt ein gemeinsames Geheimnis aus dem Vault («rufe_schluessel»):
-- So kann niemand von aussen über die Funktion rufen. Es steht in keiner Datei.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- ---------- Wer gerufen werden will ----------

create table public.rufe_abos (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  at timestamptz not null default now(),
  primary key (user_id, endpoint),
  constraint rufe_abos_endpoint_form check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  constraint rufe_abos_p256dh_form check (p256dh ~ '^[A-Za-z0-9_=-]+$' and char_length(p256dh) between 40 and 200),
  constraint rufe_abos_auth_form check (auth ~ '^[A-Za-z0-9_=-]+$' and char_length(auth) between 10 and 60)
);
create index rufe_abos_user_idx on public.rufe_abos (user_id);
alter table public.rufe_abos enable row level security;
create policy rufe_abos_lesen on public.rufe_abos for select to authenticated using (user_id = auth.uid());
create policy rufe_abos_neu on public.rufe_abos for insert to authenticated with check (user_id = auth.uid());
create policy rufe_abos_weg on public.rufe_abos for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.rufe_abos to authenticated;
-- Die Funktion «rufe» liest die Abos und räumt aufgegebene weg.
grant select, delete on public.rufe_abos to service_role;

-- Höchstens acht Geräte pro Mensch.
create or replace function public.rufe_abos_pruefen() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.rufe_abos where user_id = new.user_id) >= 8 then
    raise exception 'Zu viele Geräte' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger rufe_abos_pruefen before insert on public.rufe_abos for each row execute function public.rufe_abos_pruefen();

-- ---------- Rufen ----------

-- Kurz und auf Deutsch: «Mi 9. Dez, 14:00» in Schweizer Zeit.
create or replace function public.rufe_wann(t timestamptz) returns text
language sql immutable set search_path = public as $$
  select (array['Mo','Di','Mi','Do','Fr','Sa','So'])[extract(isodow from t at time zone 'Europe/Zurich')::int] || ' ' ||
         extract(day from t at time zone 'Europe/Zurich')::int || '. ' ||
         (array['Jan','Feb','März','Apr','Mai','Juni','Juli','Aug','Sep','Okt','Nov','Dez'])[extract(month from t at time zone 'Europe/Zurich')::int] || ', ' ||
         to_char(t at time zone 'Europe/Zurich', 'HH24:MI')
$$;

create or replace function public.rufe_vorname(id uuid) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(split_part(trim(p.name), ' ', 1), ''), p.username, 'Jemand') from public.profiles p where p.id = rufe_vorname.id
$$;

-- Ruft alle `an`, die ein Gerät angemeldet haben. Nur die Datenbank selbst darf das (kein Recht für Konten).
create or replace function public.rufen(an uuid[], titel text, text text, ziel text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  wer uuid[];
  geheim text;
begin
  select array_agg(distinct a.user_id) into wer from public.rufe_abos a where a.user_id = any(an);
  if wer is null then return; end if;
  select decrypted_secret into geheim from vault.decrypted_secrets where name = 'rufe_schluessel' limit 1;
  if geheim is null then return; end if;
  perform net.http_post(
    url := 'https://wndsxvhohrttblxyeequ.supabase.co/functions/v1/rufe',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-rufe', geheim),
    body := jsonb_build_object('an', to_jsonb(wer), 'titel', left(titel, 80), 'text', left(coalesce(text, ''), 160), 'ziel', left(coalesce(ziel, ''), 120)),
    timeout_milliseconds := 5000
  );
exception when others then
  -- Ein Ruf darf nie eine Zusage oder Nachricht verhindern.
  return;
end $$;
revoke all on function public.rufen(uuid[], text, text, text) from public, anon, authenticated;

-- Jemand kommt zu deinem Treffen mit.
create or replace function public.rufe_zusage() returns trigger
language plpgsql security definer set search_path = public as $$
declare m record;
begin
  select id, host, title, start, sample into m from public.meetups where id = new.meetup_id;
  if m is null or m.sample or m.host is null or m.host = new.user_id or m.start < now() then return new; end if;
  if public.gesperrt(m.host, new.user_id) then return new; end if;
  perform public.rufen(array[m.host], public.rufe_vorname(new.user_id) || ' kommt mit', m.title || ' · ' || public.rufe_wann(m.start), '#treffen-' || m.id);
  return new;
end $$;
create trigger rufe_zusage after insert on public.attendance for each row execute function public.rufe_zusage();

-- Dir hat jemand geschrieben. Ein Ruf pro Schwall: Kam in diesem Gespräch in den letzten fünf Minuten schon etwas, bleibt es still.
create or replace function public.rufe_nachricht() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  wer uuid[];
  titel text;
  name text := public.rufe_vorname(new.von);
begin
  if new.an is not null then
    if public.gesperrt(new.von, new.an) then return new; end if;
    if exists (select 1 from public.nachrichten n where n.von = new.von and n.an = new.an and n.id <> new.id and n.at > new.at - interval '5 minutes') then return new; end if;
    perform public.rufen(array[new.an], name || ' hat dir geschrieben', 'Öffne inscunter, um es zu lesen.', '');
  else
    if exists (select 1 from public.nachrichten n where n.meetup_id = new.meetup_id and n.id <> new.id and n.at > new.at - interval '5 minutes') then return new; end if;
    select m.title into titel from public.meetups m where m.id = new.meetup_id;
    select array_agg(x) into wer from (
      select a.user_id x from public.attendance a where a.meetup_id = new.meetup_id and not a.missed
      union select m.host from public.meetups m where m.id = new.meetup_id
    ) l where x is not null and x <> new.von and not public.gesperrt(x, new.von);
    if wer is null then return new; end if;
    perform public.rufen(wer, 'Neu in der Runde «' || coalesce(titel, 'Treffen') || '»', name || ' hat geschrieben.', '#treffen-' || new.meetup_id);
  end if;
  return new;
end $$;
create trigger rufe_nachricht after insert on public.nachrichten for each row execute function public.rufe_nachricht();

-- Eine Stunde vorher: alle fünf Minuten die Treffen, die in 55 bis 60 Minuten beginnen.
create or replace function public.rufe_erinnern() returns void
language plpgsql security definer set search_path = public as $$
declare m record; wer uuid[];
begin
  for m in select id, host, title, place, start from public.meetups
           where not sample and start > now() + interval '55 minutes' and start <= now() + interval '60 minutes' loop
    select array_agg(x) into wer from (
      select a.user_id x from public.attendance a where a.meetup_id = m.id and not a.missed
      union select m.host
    ) l where x is not null;
    if wer is not null then
      perform public.rufen(wer, 'In einer Stunde: ' || m.title, split_part(m.place, ',', 1) || ' · ' || to_char(m.start at time zone 'Europe/Zurich', 'HH24:MI'), '#treffen-' || m.id);
    end if;
  end loop;
end $$;
revoke all on function public.rufe_erinnern() from public, anon, authenticated;

select cron.schedule('rufe-erinnern', '*/5 * * * *', $$select public.rufe_erinnern()$$);
