-- Runde 39 (simuliert): «das neblige Konzertfoto weg», «scharfe Fotos von Leuten». Vorne kreisen nur noch
-- scharfe Bilder, auf denen Leute zusammen etwas machen: Schlitteln, Gipfel zu mehreren, Kanu, Schwimmen, Skatepark.
update public.reels set mit_leuten = (id in ('bw-r-018','bw-r-027','bw-r-090','bw-r-092','bw-r-124')) where sample;
