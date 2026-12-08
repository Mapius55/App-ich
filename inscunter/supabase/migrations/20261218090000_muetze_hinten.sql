-- Runde 35 (simuliert): «statt der Mütze von hinten echte Leute zeigen». Das Beispielbild b020 zeigt eine Person
-- von hinten, kein Gesicht. Es zählt beim Auffrischen nicht mehr als «mit Leuten» und rückt nicht mehr zuerst nach vorn.
do $$
begin
  perform set_config('inscunter.pflege', '1', true);
  update public.reels set mit_leuten = false where id = 'bw-r-019' and sample;
  perform set_config('inscunter.pflege', '', true);
end $$;
