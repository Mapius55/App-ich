-- Runde 37 (simuliert): Als erster Einblick stand ein Schwarzweissfoto eines älteren Mannes allein in einer Kirchenbank,
-- «fast gruselig», «etwas Junges und Farbiges». «Mit Leuten» heisst jetzt enger: Menschen, die etwas zusammen oder
-- sichtbar tun, in Farbe. Nur diese Beispiel-Beiträge rücken beim Auffrischen zuerst nach vorn (Bildbeschreibungen in
-- src/data/beispiel-credits.json). Echte Beiträge sind davon nicht betroffen.
do $$
begin
  perform set_config('inscunter.pflege', '1', true);
  update public.reels set mit_leuten = (id in ('bw-r-018', 'bw-r-027', 'bw-r-035', 'bw-r-045', 'bw-r-051', 'bw-r-052', 'bw-r-086', 'bw-r-090', 'bw-r-092', 'bw-r-100', 'bw-r-124')) where sample;
  perform set_config('inscunter.pflege', '', true);
end $$;
