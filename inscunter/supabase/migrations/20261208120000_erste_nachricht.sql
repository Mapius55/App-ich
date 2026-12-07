-- Zu zweit schreiben, auch ohne gemeinsame Runde: Jeder darf einem echten Menschen eine erste Nachricht schicken.
-- Weiter geht es erst, wenn die andere Person antwortet (oder ihr wart in einer Runde, oder ihr folgt einander).
-- Höchstens 20 neue Menschen am Tag, die noch nicht geantwortet haben. Gesperrt bleibt gesperrt. Beispiel-Menschen lesen nichts.
create or replace function public.darf_direkt(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select a is not null and b is not null and a <> b and not public.gesperrt(a, b)
    and not coalesce((select p.sample from public.profiles p where p.id = b), true) and (
    exists (select 1 from public.attendance x join public.attendance y on y.meetup_id = x.meetup_id
            where x.user_id = a and y.user_id = b and not x.missed and not y.missed)
    or (exists (select 1 from public.follows f where f.follower = a and f.followee = b)
        and exists (select 1 from public.follows f where f.follower = b and f.followee = a))
    or exists (select 1 from public.nachrichten n where n.von = b and n.an = a)
    or (not exists (select 1 from public.nachrichten n where n.von = a and n.an = b)
        and (select count(distinct n.an) from public.nachrichten n
             where n.von = a and n.an is not null and n.at > now() - interval '1 day'
               and not exists (select 1 from public.nachrichten r where r.von = n.an and r.an = a)) < 20))
$$;
