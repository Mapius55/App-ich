-- inscunter: die gemeinsame Welt.
-- Alle lesen über die Funktion welt(); geschrieben wird direkt in die Tabellen, und die
-- Regeln darunter (RLS, Prüfungen, Auslöser) sorgen dafür, dass jede Person nur Eigenes ändert.
-- Ein Gast (ohne Konto) liest, schreibt nichts und sieht keinen genauen Treffpunkt.

-- ---------- Prüfungen für Bilder und Videos ----------
-- Gespeichert wird nie eine fremde Adresse, nur der Pfad im eigenen Speicher («path»)
-- oder der Name einer Datei, die mit der App ausgeliefert wird («url»).

create or replace function public.medium_ok(m jsonb) returns boolean
language sql immutable as $$
  select m is null or (
    jsonb_typeof(m) = 'object'
    and m->>'kind' in ('photo', 'video')
    and ((m ? 'path') or (m ? 'url'))
    and coalesce(m->>'path', 'a/a') ~ '^[A-Za-z0-9-]{1,40}/[A-Za-z0-9._-]{1,80}$'
    and coalesce(m->>'posterPath', 'a/a') ~ '^[A-Za-z0-9-]{1,40}/[A-Za-z0-9._-]{1,80}$'
    and coalesce(m->>'url', 'a') ~ '^[A-Za-z0-9._-]{1,80}$'
    and coalesce(m->>'poster', 'a') ~ '^[A-Za-z0-9._-]{1,80}$'
    and not (m ? 'blob') and not (m ? 'posterBlob')
    and coalesce(m->>'look', 'a') ~ '^[a-z]{1,12}$'
    and octet_length(m::text) <= 600
  )
$$;

-- Ein Lied zu einem Beitrag oder einer Story: eines, das mit der App kommt («id»), oder eine eigene Tondatei («path»).
create or replace function public.lied_ok(s jsonb) returns boolean
language sql immutable as $$
  select s is null or (
    jsonb_typeof(s) = 'object'
    and ((s ? 'id') or (s ? 'path'))
    and coalesce(s->>'id', 'l00') ~ '^l[0-9]{2}$'
    and coalesce(s->>'path', 'a/a') ~ '^[A-Za-z0-9-]{1,40}/[A-Za-z0-9._-]{1,80}$'
    and char_length(coalesce(s->>'title', '')) <= 40
    and not (s ? 'blob')
    and octet_length(s::text) <= 300
  )
$$;

create or replace function public.folien_ok(s jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(s) = 'array'
    and jsonb_array_length(s) between 1 and 8
    and not exists (select 1 from jsonb_array_elements(s) e where jsonb_typeof(e) <> 'object' or not public.medium_ok(e))
$$;

-- ---------- Tabellen ----------

create table public.profiles (
  id uuid primary key,
  username text not null,
  name text not null default '',
  about text,
  region text not null default '',
  avatar jsonb,
  photo jsonb,
  -- Beispiel-Konten bringen eine Zahl mit; dazu kommen alle, die wirklich folgen.
  followers_base integer not null default 0,
  -- erfundener Mensch der Beispiel-Welt
  sample boolean not null default false,
  created_at timestamptz not null default now(),
  constraint profiles_username_form check (username ~ '^[a-z0-9][a-z0-9._]{2,19}$'),
  constraint profiles_name_len check (char_length(name) <= 40),
  constraint profiles_about_len check (about is null or char_length(about) <= 40),
  constraint profiles_region_len check (char_length(region) <= 40),
  constraint profiles_avatar_ok check (public.medium_ok(avatar)),
  constraint profiles_photo_ok check (public.medium_ok(photo))
);
create unique index profiles_username_key on public.profiles (username);

create table public.meetups (
  id text primary key,
  host uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null,
  short text not null default '',
  runde text not null default '',
  start timestamptz not null,
  duration_min integer not null default 120,
  place text not null default '',
  region text not null default '',
  facts text not null default '',
  capacity integer not null default 6,
  cover jsonb,
  form text not null default 'g',
  after text,
  way jsonb,
  sample boolean not null default false,
  -- Ein Beispiel-Treffen mit diesem Zeichen steht jede Woche wieder an.
  weekly boolean not null default false,
  created_at timestamptz not null default now(),
  constraint meetups_id_form check (id ~ '^[A-Za-z0-9_~-]{3,60}$'),
  constraint meetups_title_len check (char_length(title) between 1 and 60),
  constraint meetups_text_len check (char_length(short) <= 40 and char_length(runde) <= 60 and char_length(place) <= 80 and char_length(region) <= 40 and char_length(facts) <= 120 and (after is null or char_length(after) <= 60)),
  constraint meetups_duration check (duration_min between 30 and 1440),
  constraint meetups_capacity check (capacity between 2 and 20),
  constraint meetups_cover_ok check (public.medium_ok(cover)),
  constraint meetups_form check (form in ('g', 'w', 'd', 'h', 'ski')),
  constraint meetups_way_size check (way is null or octet_length(way::text) <= 400)
);
create index meetups_start_idx on public.meetups (start);

create table public.attendance (
  meetup_id text not null references public.meetups (id) on delete cascade on update cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- zugesagt und nicht gekommen: Das sieht nur die Person selbst.
  missed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (meetup_id, user_id)
);
create index attendance_user_idx on public.attendance (user_id);

create table public.reels (
  id text primary key,
  author uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  slides jsonb not null,
  parts jsonb,
  caption text not null default '',
  taken_at timestamptz not null default now(),
  meetup_id text,
  track jsonb,
  song jsonb,
  sample boolean not null default false,
  constraint reels_id_form check (id ~ '^[A-Za-z0-9_-]{3,60}$'),
  constraint reels_slides_ok check (public.folien_ok(slides)),
  constraint reels_caption_len check (char_length(caption) <= 80),
  constraint reels_parts_size check (parts is null or (jsonb_typeof(parts) = 'array' and octet_length(parts::text) <= 40000)),
  constraint reels_track_size check (track is null or octet_length(track::text) <= 6000),
  constraint reels_song_ok check (public.lied_ok(song))
);
create index reels_taken_idx on public.reels (taken_at desc);
create index reels_author_idx on public.reels (author);

create table public.stories (
  id text primary key,
  author uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  media jsonb not null,
  parts jsonb,
  at timestamptz not null default now(),
  meetup_id text,
  song jsonb,
  sample boolean not null default false,
  constraint stories_id_form check (id ~ '^[A-Za-z0-9_~-]{3,60}$'),
  constraint stories_media_ok check (jsonb_typeof(media) = 'object' and public.medium_ok(media)),
  constraint stories_parts_size check (parts is null or (jsonb_typeof(parts) = 'array' and octet_length(parts::text) <= 8000)),
  constraint stories_song_ok check (public.lied_ok(song))
);
create index stories_at_idx on public.stories (at desc);

create table public.comments (
  id text primary key,
  reel_id text not null references public.reels (id) on delete cascade on update cascade,
  author uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null default '',
  at timestamptz not null default now(),
  loop jsonb,
  meetup_id text,
  sample boolean not null default false,
  constraint comments_id_form check (id ~ '^[A-Za-z0-9_-]{3,60}$'),
  constraint comments_body_len check (char_length(body) <= 280),
  constraint comments_loop_ok check (public.medium_ok(loop)),
  constraint comments_not_empty check (body <> '' or loop is not null)
);
create index comments_reel_idx on public.comments (reel_id, at);

create table public.likes (
  reel_id text not null references public.reels (id) on delete cascade on update cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reel_id, user_id)
);

create table public.saves (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null,
  target text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, kind, target),
  constraint saves_kind check (kind in ('reel', 'treffen')),
  constraint saves_target_form check (target ~ '^[A-Za-z0-9_~-]{3,60}$')
);

create table public.follows (
  follower uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  followee uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  constraint follows_not_self check (follower <> followee)
);
create index follows_followee_idx on public.follows (followee);

-- Wer fremde Inhalte entfernen darf. Wird nur von Hand gefüllt (SQL), nie über die App.
create table public.admins (
  user_id uuid primary key references public.profiles (id) on delete cascade
);

-- Wann die Beispiel-Welt zuletzt aufgefrischt wurde.
create table public.stand (
  key text primary key,
  at timestamptz not null
);

-- ---------- Hilfen ----------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid())
$$;

-- Kommt eine Änderung von einem Menschen über die App? Nicht, wenn gerade die Beispiel-Welt gepflegt wird.
create or replace function public.von_app() returns boolean
language sql stable as $$
  select auth.uid() is not null and coalesce(current_setting('inscunter.pflege', true), '') <> '1'
$$;

-- ---------- Auslöser: Was die App nicht selbst bestimmen darf ----------
-- Über die App (auth.uid() ist gesetzt) gehören Urheber und Zeit dem Server.
-- Beispiel-Inhalte kommen per SQL und behalten ihre Werte.

create or replace function public.profiles_schutz() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  if tg_op = 'INSERT' then
    new.id := auth.uid();
    new.sample := false;
    new.followers_base := 0;
    new.created_at := now();
  else
    new.id := old.id;
    new.sample := old.sample;
    new.followers_base := old.followers_base;
    new.created_at := old.created_at;
  end if;
  new.name := btrim(new.name);
  new.region := btrim(new.region);
  return new;
end $$;
create trigger profiles_schutz before insert or update on public.profiles for each row execute function public.profiles_schutz();

create or replace function public.reels_stempel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.author := auth.uid();
  new.taken_at := now();
  new.sample := false;
  if (select count(*) from public.reels r where r.author = new.author and r.taken_at > now() - interval '1 day') >= 40 then
    raise exception 'zu_viel' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger reels_stempel before insert on public.reels for each row execute function public.reels_stempel();

create or replace function public.stories_stempel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.author := auth.uid();
  new.at := now();
  new.sample := false;
  if (select count(*) from public.stories s where s.author = new.author and s.at > now() - interval '1 day') >= 40 then
    raise exception 'zu_viel' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger stories_stempel before insert on public.stories for each row execute function public.stories_stempel();

create or replace function public.comments_stempel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.author := auth.uid();
  new.at := now();
  new.sample := false;
  new.body := btrim(new.body);
  if (select count(*) from public.comments c where c.author = new.author and c.at > now() - interval '1 day') >= 300 then
    raise exception 'zu_viel' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger comments_stempel before insert on public.comments for each row execute function public.comments_stempel();

create or replace function public.meetups_stempel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  new.host := auth.uid();
  new.sample := false;
  new.weekly := false;
  new.created_at := now();
  new.capacity := least(12, greatest(2, new.capacity));
  if new.start < now() - interval '1 hour' or new.start > now() + interval '400 days' then
    raise exception 'zeit' using errcode = 'P0001';
  end if;
  if (select count(*) from public.meetups m where m.host = new.host and m.created_at > now() - interval '1 day') >= 20 then
    raise exception 'zu_viel' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger meetups_stempel before insert on public.meetups for each row execute function public.meetups_stempel();

-- Wer einlädt, kommt selbst.
create or replace function public.meetups_gastgeber() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.von_app() then return new; end if;
  insert into public.attendance (meetup_id, user_id) values (new.id, new.host) on conflict do nothing;
  return new;
end $$;
create trigger meetups_gastgeber after insert on public.meetups for each row execute function public.meetups_gastgeber();

-- Zusagen: nur für sich selbst, nur solange das Treffen ansteht und Plätze frei sind.
create or replace function public.attendance_pruefen() returns trigger
language plpgsql security definer set search_path = public as $$
declare m public.meetups%rowtype;
begin
  if not public.von_app() then return new; end if;
  new.user_id := auth.uid();
  new.missed := false;
  new.created_at := now();
  -- Die Zeile des Treffens sperren: So nehmen zwei Zusagen nie denselben letzten Platz.
  select * into m from public.meetups where id = new.meetup_id for update;
  if not found then raise exception 'weg' using errcode = 'P0001'; end if;
  if m.start + make_interval(mins => m.duration_min) < now() then raise exception 'vorbei' using errcode = 'P0001'; end if;
  if (select count(*) from public.attendance a where a.meetup_id = new.meetup_id and not a.missed and a.user_id <> new.user_id) >= m.capacity then
    raise exception 'voll' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger attendance_pruefen before insert on public.attendance for each row execute function public.attendance_pruefen();

-- Absagen: Wer einlädt, bleibt.
create or replace function public.attendance_absage() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Fällt ein Treffen oder ein Konto weg, gehen seine Zusagen mit.
  if not public.von_app() or pg_trigger_depth() > 1 then return old; end if;
  if exists (select 1 from public.meetups m where m.id = old.meetup_id and m.host = old.user_id) then
    raise exception 'gastgeber' using errcode = 'P0001';
  end if;
  return old;
end $$;
create trigger attendance_absage before delete on public.attendance for each row execute function public.attendance_absage();

-- ---------- Rechte ----------

alter table public.profiles enable row level security;
alter table public.meetups enable row level security;
alter table public.attendance enable row level security;
alter table public.reels enable row level security;
alter table public.stories enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;
alter table public.saves enable row level security;
alter table public.follows enable row level security;
alter table public.admins enable row level security;
alter table public.stand enable row level security;

revoke all on public.profiles, public.meetups, public.attendance, public.reels, public.stories, public.comments, public.likes, public.saves, public.follows, public.admins, public.stand from anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, delete on public.meetups, public.attendance, public.reels, public.stories, public.comments, public.likes, public.saves, public.follows to authenticated;

create policy "alle mit Konto lesen" on public.profiles for select to authenticated using (true);
create policy "eigenes Profil anlegen" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "eigenes Profil ändern" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "alle mit Konto lesen" on public.meetups for select to authenticated using (true);
create policy "selbst einladen" on public.meetups for insert to authenticated with check (host = auth.uid());
create policy "eigenes Treffen entfernen" on public.meetups for delete to authenticated using (host = auth.uid() or public.is_admin());

create policy "alle mit Konto lesen" on public.attendance for select to authenticated using (true);
create policy "selbst zusagen" on public.attendance for insert to authenticated with check (user_id = auth.uid());
create policy "selbst absagen" on public.attendance for delete to authenticated using (user_id = auth.uid());

create policy "alle mit Konto lesen" on public.reels for select to authenticated using (true);
create policy "selbst zeigen" on public.reels for insert to authenticated with check (author = auth.uid());
create policy "Eigenes entfernen" on public.reels for delete to authenticated using (author = auth.uid() or public.is_admin());

create policy "alle mit Konto lesen" on public.stories for select to authenticated using (true);
create policy "selbst zeigen" on public.stories for insert to authenticated with check (author = auth.uid());
create policy "Eigenes entfernen" on public.stories for delete to authenticated using (author = auth.uid() or public.is_admin());

create policy "alle mit Konto lesen" on public.comments for select to authenticated using (true);
create policy "selbst schreiben" on public.comments for insert to authenticated with check (author = auth.uid());
create policy "Eigenes entfernen" on public.comments for delete to authenticated using (author = auth.uid() or public.is_admin());

create policy "eigene Herzen" on public.likes for select to authenticated using (user_id = auth.uid());
create policy "Herz geben" on public.likes for insert to authenticated with check (user_id = auth.uid());
create policy "Herz nehmen" on public.likes for delete to authenticated using (user_id = auth.uid());

create policy "eigenes Gemerktes" on public.saves for select to authenticated using (user_id = auth.uid());
create policy "merken" on public.saves for insert to authenticated with check (user_id = auth.uid());
create policy "nicht mehr merken" on public.saves for delete to authenticated using (user_id = auth.uid());

create policy "wem ich folge" on public.follows for select to authenticated using (follower = auth.uid());
create policy "folgen" on public.follows for insert to authenticated with check (follower = auth.uid());
create policy "nicht mehr folgen" on public.follows for delete to authenticated using (follower = auth.uid());

-- ---------- Speicher für Fotos, Videos und eigene Tondateien ----------
-- Öffentlich lesbar, schreiben nur in den eigenen Ordner (Name = eigene Kennung).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('medien', 'medien', true, 52428800, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm',
  'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/wav', 'audio/ogg', 'audio/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "medien: in den eigenen Ordner laden" on storage.objects for insert to authenticated
  with check (bucket_id = 'medien' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "medien: Eigenes sehen" on storage.objects for select to authenticated
  using (bucket_id = 'medien' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "medien: Eigenes entfernen" on storage.objects for delete to authenticated
  using (bucket_id = 'medien' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Die Beispiel-Welt frisch halten ----------
-- Läuft höchstens alle 20 Minuten, angestossen vom Lesen der Welt:
-- wöchentliche Beispiel-Treffen stehen wieder an, einige Beispiel-Stories sind von heute,
-- und ab und zu rückt ein älterer Beispiel-Beitrag nach vorn.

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
    insert into public.meetups (id, host, title, short, runde, start, duration_min, place, region, facts, capacity, cover, form, after, way, sample, weekly)
    values (neu_id, m.host, m.title, m.short, m.runde, neu_start, m.duration_min, m.place, m.region, m.facts, m.capacity, m.cover, m.form, m.after, m.way, true, true)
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
  --    mit seinen Beispiel-Kommentaren im selben Abstand.
  if not exists (select 1 from public.reels where sample and taken_at > now() - interval '3 hours') then
    select id, taken_at into r from public.reels where sample order by taken_at asc limit 1;
    if found then
      schritt := (now() - (random() * interval '40 minutes')) - r.taken_at;
      update public.reels set taken_at = taken_at + schritt where id = r.id;
      update public.comments set at = least(at + schritt, now()) where reel_id = r.id and sample;
    end if;
  end if;
  perform set_config('inscunter.pflege', '', true);
end $$;

-- ---------- Lesen: die ganze Welt in einem Zug ----------

create or replace function public.welt() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ich uuid := auth.uid();
  antwort jsonb;
begin
  -- Die Pflege der Beispiel-Welt darf das Lesen nie aufhalten.
  begin
    perform public.beispiel_pflegen();
  exception when others then
    raise warning 'beispiel_pflegen: %', sqlerrm;
  end;
  select jsonb_build_object(
    'now', now(),
    'me', ich,
    'users', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'username', p.username, 'name', p.name, 'about', p.about, 'region', p.region,
        'avatar', p.avatar, 'photo', p.photo, 'sample', p.sample,
        'followers', p.followers_base + (select count(*) from public.follows f where f.followee = p.id)))
      from public.profiles p), '[]'::jsonb),
    'reels', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.taken_at desc)
      from (select id, author, slides, parts, caption, taken_at, meetup_id, track, song from public.reels order by taken_at desc limit 300) x), '[]'::jsonb),
    'stories', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.at asc)
      from (select id, author, media, parts, at, meetup_id, song from public.stories where at > now() - interval '24 hours' order by at desc limit 300) x), '[]'::jsonb),
    'meetups', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'host', m.host, 'title', m.title, 'short', m.short, 'runde', m.runde, 'start', m.start,
        'duration_min', m.duration_min,
        -- Den genauen Treffpunkt sieht nur, wer ein Konto hat.
        'place', case when ich is null then '' else m.place end,
        'region', m.region, 'facts', m.facts, 'capacity', m.capacity, 'cover', m.cover, 'form', m.form,
        'after', m.after, 'way', case when ich is null then null else m.way end, 'sample', m.sample,
        'with', coalesce((select jsonb_agg(a.user_id order by a.created_at) from public.attendance a where a.meetup_id = m.id and not a.missed), '[]'::jsonb),
        'missed', coalesce((select jsonb_agg(a.user_id) from public.attendance a where a.meetup_id = m.id and a.missed and a.user_id = ich), '[]'::jsonb)))
      from public.meetups m where m.start > now() - interval '400 days'), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.at asc)
      from (select c.id, c.reel_id, c.author, c.body, c.at, c.loop, c.meetup_id from public.comments c
            where c.reel_id in (select id from public.reels order by taken_at desc limit 300)
            order by c.at desc limit 3000) x), '[]'::jsonb),
    'mine', case when ich is null then null else jsonb_build_object(
      'profile', (select to_jsonb(p) - 'followers_base' - 'created_at' from public.profiles p where p.id = ich),
      'likes', coalesce((select jsonb_agg(l.reel_id) from public.likes l where l.user_id = ich), '[]'::jsonb),
      'saves', coalesce((select jsonb_agg(s.target) from public.saves s where s.user_id = ich and s.kind = 'reel'), '[]'::jsonb),
      'saved_meetups', coalesce((select jsonb_agg(s.target) from public.saves s where s.user_id = ich and s.kind = 'treffen'), '[]'::jsonb),
      'follows', coalesce((select jsonb_agg(f.followee) from public.follows f where f.follower = ich), '[]'::jsonb),
      'admin', public.is_admin()) end
  ) into antwort;
  return antwort;
end $$;

-- Ist ein Benutzername noch frei? Namen sind öffentlich, die Antwort verrät sonst nichts.
create or replace function public.benutzername_frei(name text) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles p where p.username = lower(btrim(name)))
$$;

-- Das eigene Konto löschen: Profil und alles Eigene, dann die Anmeldung selbst.
-- Die Dateien im Speicher entfernt die App vorher über den Speicher-Dienst.
create or replace function public.konto_loeschen() returns void
language plpgsql security definer set search_path = public as $$
declare ich uuid := auth.uid();
begin
  if ich is null then raise exception 'ohne_konto' using errcode = 'P0001'; end if;
  delete from public.meetups where host = ich;
  delete from public.profiles where id = ich;
  delete from auth.users where id = ich;
end $$;

revoke all on function public.von_app() from public;
grant execute on function public.von_app() to anon, authenticated, service_role;
revoke all on function public.welt(), public.benutzername_frei(text), public.konto_loeschen(), public.beispiel_pflegen(), public.is_admin() from public;
revoke all on function public.profiles_schutz(), public.reels_stempel(), public.stories_stempel(), public.comments_stempel(), public.meetups_stempel(), public.meetups_gastgeber(), public.attendance_pruefen(), public.attendance_absage() from public;
grant execute on function public.welt(), public.benutzername_frei(text) to anon, authenticated;
grant execute on function public.konto_loeschen(), public.is_admin() to authenticated;
