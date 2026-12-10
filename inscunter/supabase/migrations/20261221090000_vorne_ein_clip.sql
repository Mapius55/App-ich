-- Runde 47 (simuliert): «die Einblicke müssten sich bewegen wie ein Clip, nicht nur ein Sonnenuntergang-Stockfoto».
-- Ein Beispiel-Clip (Bike-Trail, aus der Sicht der Fahrerin) steht vorne bei den Einblicken. Er bleibt als Beispiel markiert.
insert into public.reels (id, author, slides, caption, taken_at, meetup_id, sample, mit_leuten)
values ('bw-r-201', '0b5e17e0-0000-4000-8000-000000000040',
  '[{"kind":"video","url":"r06.mp4","poster":"r06-poster.jpg","credit":"r06","duration":12}]'::jsonb,
  'trail nach der schule, wurzeln inklusive', now() - interval '1 minute', null, true, true)
on conflict (id) do nothing;
