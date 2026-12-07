-- «Wer ist auch neu?» Befund Runde 4 (simuliert): Wer schüchtern ist, geht nicht allein zu Fremden.
-- Bei offenen Runden zählt der Server, wie viele Zugesagte dort noch niemanden kennen:
-- niemandem folgen, dem keiner folgt, und mit niemandem schon bei einem Treffen waren. Nur die Zahl geht hinaus, nie Namen.

create or replace function public.neu_hier(mid text) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.attendance a
  where a.meetup_id = mid and not a.missed
    and not exists (
      select 1 from public.attendance b
      where b.meetup_id = mid and not b.missed and b.user_id <> a.user_id
        and (exists (select 1 from public.follows f
                     where (f.follower = a.user_id and f.followee = b.user_id) or (f.follower = b.user_id and f.followee = a.user_id))
          or exists (select 1 from public.attendance x
                     join public.attendance y on y.meetup_id = x.meetup_id and y.user_id = b.user_id and not y.missed
                     join public.meetups mm on mm.id = x.meetup_id
                     where x.user_id = a.user_id and not x.missed and x.meetup_id <> mid and mm.start < now())))
$$;

create or replace function public.treffen_json_alle(ids text[], ich uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'host', m.host, 'title', m.title, 'short', m.short, 'runde', m.runde, 'start', m.start,
    'duration_min', m.duration_min, 'place', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.place else '' end,
    'region', m.region, 'facts', m.facts, 'capacity', m.capacity, 'cover', m.cover, 'form', m.form,
    'after', m.after, 'way', case when m.host = ich or public.passt_fuer(m.fuer, ich) then m.way end, 'sample', m.sample, 'fuer', m.fuer,
    'privat', m.privat,
    'neu_hier', case when m.privat then 0 else public.neu_hier(m.id) end,
    'gaeste', case when m.privat then
      coalesce((select jsonb_agg(z.name order by z.created_at) from public.link_zusagen z where z.meetup_id = m.id), '[]'::jsonb)
      else '[]'::jsonb end,
    'with', case when m.host = ich or public.passt_fuer(m.fuer, ich) then
      coalesce((select jsonb_agg(a.user_id order by a.created_at) from public.attendance a where a.meetup_id = m.id and not a.missed), '[]'::jsonb)
      else '[]'::jsonb end,
    'missed', case when ich is null then '[]'::jsonb else
      coalesce((select jsonb_agg(a.user_id) from public.attendance a where a.meetup_id = m.id and a.missed and a.user_id = ich), '[]'::jsonb) end)
    order by m.start), '[]'::jsonb)
  from public.meetups m where m.id = any (ids)
$$;

revoke all on function public.neu_hier(text), public.treffen_json_alle(text[], uuid) from public, anon, authenticated;
