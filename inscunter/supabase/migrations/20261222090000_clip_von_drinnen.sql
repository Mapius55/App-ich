-- Runde 50 (simuliert): «der Clip ist so unscharf», «einen Einblick von drinnen zeigen, nicht nur Natur»,
-- «scharfe Clips von Leuten statt von leeren Wegen». Vorne steht jetzt ein ruhiger, scharfer Clip mit Händen
-- an der Töpferscheibe, aus der Stadt. Er bleibt als Beispiel markiert.
insert into public.reels (id, author, slides, caption, taken_at, meetup_id, sample, mit_leuten)
values ('bw-r-202', '0b5e17e0-0000-4000-8000-000000000056',
  '[{"kind":"video","url":"r12.mp4","poster":"r12-poster.jpg","credit":"r12","duration":8}]'::jsonb,
  'töpferabend im atelier, meine schale wird schief', now(), null, true, true)
on conflict (id) do nothing;
