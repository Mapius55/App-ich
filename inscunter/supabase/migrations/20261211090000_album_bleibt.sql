-- Das Album bleibt bei der Runde (Befund Runde 2, simuliert: «Album später für alle» störte, mehrere wollten selbst bestimmen).
-- Vorher sahen es 24 Stunden nach dem Ende alle mit Konto. Jetzt nur, wer dabei war.
-- Wer ein Bild allen zeigen will, schneidet daraus selbst einen Einblick: Das entscheidet jede und jeder für sich.
create or replace function public.album_offen(m text) returns boolean
language sql stable security definer set search_path = public as $$
  select false
$$;
