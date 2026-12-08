-- Runde 31 (simuliert): «oben bei Einblicke ein Nebelbaum, wirkt wie der Wetterbericht», «lieber Leute».
-- Beim Auffrischen der Beispiel-Welt rücken zuerst Beispiel-Beiträge nach vorn, deren erstes Bild Menschen zeigt
-- (laut Bildbeschreibung in src/data/beispiel-credits.json). Echte Beiträge sind davon nicht betroffen.
alter table public.reels add column if not exists mit_leuten boolean not null default false;
update public.reels set mit_leuten = true where sample and id in ('bw-r-006', 'bw-r-013', 'bw-r-014', 'bw-r-018', 'bw-r-019', 'bw-r-020', 'bw-r-023', 'bw-r-027', 'bw-r-028', 'bw-r-035', 'bw-r-036', 'bw-r-041', 'bw-r-043', 'bw-r-044', 'bw-r-045', 'bw-r-046', 'bw-r-048', 'bw-r-051', 'bw-r-052', 'bw-r-053', 'bw-r-056', 'bw-r-058', 'bw-r-069', 'bw-r-082', 'bw-r-083', 'bw-r-086', 'bw-r-090', 'bw-r-092', 'bw-r-093', 'bw-r-099', 'bw-r-100', 'bw-r-103', 'bw-r-105', 'bw-r-119', 'bw-r-124', 'bw-r-128', 'bw-r-129', 'bw-r-130');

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
  --    mit seinen Beispiel-Kommentaren im selben Abstand. Zuerst die, deren erstes Bild Menschen zeigt.
  if not exists (select 1 from public.reels where sample and taken_at > now() - interval '3 hours') then
    select id, taken_at into r from public.reels where sample order by mit_leuten desc, taken_at asc limit 1;
    if found then
      schritt := (now() - (random() * interval '40 minutes')) - r.taken_at;
      update public.reels set taken_at = taken_at + schritt where id = r.id;
      update public.comments set at = least(at + schritt, now()) where reel_id = r.id and sample;
    end if;
  end if;
  perform set_config('inscunter.pflege', '', true);
end $$;
