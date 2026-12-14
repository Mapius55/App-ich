-- Run Monitor: accounts' names, groups, runs and the bucket for the films.
--
-- Every name starts with rm_, so this schema can live in a Supabase project
-- that also serves other apps. Nothing here touches their tables.
--
-- Who may do what:
--   * A run belongs to the account that filmed it. Only that account changes or deletes it.
--   * A run shared with a group can be read by everyone in that group, film included.
--   * Groups are entered with a code. Joining, leaving and removing go through
--     functions, never through direct writes to the membership table.

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- tables

create table public.rm_profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.rm_groups (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(btrim(name)) between 1 and 60),
  code       text not null unique check (code ~ '^[A-Z0-9]{6,12}$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.rm_members (
  group_id  uuid not null references public.rm_groups (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  role      text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index rm_members_user on public.rm_members (user_id);

create table public.rm_runs (
  id          uuid primary key,
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  group_id    uuid references public.rm_groups (id) on delete set null,
  athlete     text not null default '' check (char_length(athlete) <= 40),
  recorded_at timestamptz not null,
  duration_ms integer not null default 0 check (duration_ms >= 0),
  start_ms    integer check (start_ms >= 0),
  finish_ms   integer check (finish_ms >= 0),
  -- [{ "id": "...", "type": "split" | "pen2" | "pen50", "t": 12345, "gate": 7 }]
  marks       jsonb not null default '[]'::jsonb check (jsonb_typeof(marks) = 'array' and pg_column_size(marks) < 20000),
  note        text not null default '' check (char_length(note) <= 2000),
  mime        text not null default '' check (char_length(mime) <= 60),
  size_bytes  bigint not null default 0 check (size_bytes >= 0),
  -- a small JPEG as data URL
  thumb       text check (thumb is null or char_length(thumb) < 90000),
  -- where the film lies in the bucket; always inside the owner's own folder
  video_path  text check (video_path is null or video_path like owner_id::text || '/%'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index rm_runs_owner on public.rm_runs (owner_id);
create index rm_runs_group on public.rm_runs (group_id) where group_id is not null;
create unique index rm_runs_video on public.rm_runs (video_path) where video_path is not null;

-- the change time is the database's, never the phone's: devices compare against it
create function public.rm_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  if tg_op = 'UPDATE' then
    new.owner_id := old.owner_id;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;

create trigger rm_runs_touch before insert or update on public.rm_runs
  for each row execute function public.rm_touch();

-- ---------------------------------------------------------------- helpers

-- "security definer": these look into the membership table on behalf of the
-- caller, so the policies below do not have to read it themselves (which would
-- make them depend on their own result).

create function public.rm_is_member(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rm_members m
    where m.group_id = p_group and m.user_id = (select auth.uid())
  );
$$;

create function public.rm_is_admin(p_group uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rm_members m
    where m.group_id = p_group and m.user_id = (select auth.uid()) and m.role = 'admin'
  );
$$;

create function public.rm_shares_group(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.rm_members mine
    join public.rm_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = (select auth.uid()) and theirs.user_id = p_user
  );
$$;

-- a film may be read by the people of the group its run is shared with
create function public.rm_can_read_video(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.rm_runs r
    join public.rm_members m on m.group_id = r.group_id
    where r.video_path = p_path and m.user_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------- row level security

alter table public.rm_profiles enable row level security;
alter table public.rm_groups   enable row level security;
alter table public.rm_members  enable row level security;
alter table public.rm_runs     enable row level security;

create policy rm_profiles_read on public.rm_profiles for select to authenticated
  using (id = (select auth.uid()) or public.rm_shares_group(id));
create policy rm_profiles_insert on public.rm_profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy rm_profiles_update on public.rm_profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy rm_groups_read on public.rm_groups for select to authenticated
  using (public.rm_is_member(id));

create policy rm_members_read on public.rm_members for select to authenticated
  using (public.rm_is_member(group_id));

create policy rm_runs_read on public.rm_runs for select to authenticated
  using (owner_id = (select auth.uid()) or (group_id is not null and public.rm_is_member(group_id)));
create policy rm_runs_insert on public.rm_runs for insert to authenticated
  with check (owner_id = (select auth.uid()) and (group_id is null or public.rm_is_member(group_id)));
create policy rm_runs_update on public.rm_runs for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and (group_id is null or public.rm_is_member(group_id)));
create policy rm_runs_delete on public.rm_runs for delete to authenticated
  using (owner_id = (select auth.uid()));

-- Supabase opens every new table in "public" to the API roles. Close them, then
-- hand out exactly what the app needs; the policies above narrow it further.
revoke all on public.rm_profiles, public.rm_groups, public.rm_members, public.rm_runs from public, anon, authenticated;
grant select, insert, update on public.rm_profiles to authenticated;
grant select on public.rm_groups, public.rm_members to authenticated;
grant select, insert, update, delete on public.rm_runs to authenticated;

-- ---------------------------------------------------------------- groups

create function public.rm_group_json(p_group uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', g.id,
    'name', g.name,
    'code', g.code,
    'members', coalesce((
      select jsonb_agg(
        jsonb_build_object('userId', m.user_id, 'name', coalesce(p.name, ''), 'role', m.role)
        order by m.joined_at, m.user_id)
      from public.rm_members m
      left join public.rm_profiles p on p.id = m.user_id
      where m.group_id = g.id), '[]'::jsonb)
  )
  from public.rm_groups g
  where g.id = p_group;
$$;

create function public.rm_my_groups() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(public.rm_group_json(m.group_id) order by m.joined_at), '[]'::jsonb)
  from public.rm_members m
  where m.user_id = (select auth.uid());
$$;

-- six characters without the look-alikes 0/O and 1/I
create function public.rm_new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  loop
    select string_agg(substr(letters, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1), '')
      into v_code from generate_series(1, 6);
    exit when not exists (select 1 from public.rm_groups g where g.code = v_code);
  end loop;
  return v_code;
end $$;

create function public.rm_create_group(p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  gid uuid;
begin
  if me is null then raise exception 'rm_not_allowed'; end if;
  if (select count(*) from public.rm_members m where m.user_id = me) >= 20 then
    raise exception 'rm_not_allowed';
  end if;
  insert into public.rm_groups (name, code, created_by)
    values (btrim(p_name), public.rm_new_code(), me)
    returning id into gid;
  insert into public.rm_members (group_id, user_id, role) values (gid, me, 'admin');
  return public.rm_group_json(gid);
end $$;

create function public.rm_join_group(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  gid uuid;
begin
  if me is null then raise exception 'rm_not_allowed'; end if;
  select g.id into gid from public.rm_groups g where g.code = upper(btrim(p_code));
  if gid is null then
    -- slows down guessing codes
    perform pg_sleep(0.4);
    raise exception 'rm_no_such_code';
  end if;
  insert into public.rm_members (group_id, user_id) values (gid, me) on conflict do nothing;
  return public.rm_group_json(gid);
end $$;

-- Takes someone out of a group. Their runs leave the group with them; a group
-- without people is removed, and a group without an admin gets its longest-standing member.
create function public.rm_drop_member(p_group uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.rm_members m where m.group_id = p_group and m.user_id = p_user;
  if not found then return; end if;
  update public.rm_runs r set group_id = null where r.group_id = p_group and r.owner_id = p_user;
  if not exists (select 1 from public.rm_members m where m.group_id = p_group) then
    delete from public.rm_groups g where g.id = p_group;
  elsif not exists (select 1 from public.rm_members m where m.group_id = p_group and m.role = 'admin') then
    update public.rm_members m set role = 'admin'
    where m.group_id = p_group
      and m.user_id = (select x.user_id from public.rm_members x where x.group_id = p_group order by x.joined_at, x.user_id limit 1);
  end if;
end $$;

create function public.rm_leave_group(p_group uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'rm_not_allowed'; end if;
  perform public.rm_drop_member(p_group, auth.uid());
end $$;

create function public.rm_remove_member(p_group uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.rm_is_admin(p_group) then raise exception 'rm_not_allowed'; end if;
  perform public.rm_drop_member(p_group, p_user);
end $$;

-- Deletes the calling account. The app removes the films from the bucket first.
-- Only accounts made by Run Monitor (they carry a username in their sign-up data
-- and sit on its own address domain) can be deleted here, so an account of
-- another app in the same project is never touched.
create function public.rm_delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  gid uuid;
begin
  if me is null then raise exception 'rm_not_allowed'; end if;
  if not exists (select 1 from auth.users u where u.id = me and u.email like '%@nutzer.run-monitor.example') then
    raise exception 'rm_not_allowed';
  end if;
  for gid in select m.group_id from public.rm_members m where m.user_id = me loop
    perform public.rm_drop_member(gid, me);
  end loop;
  delete from public.rm_runs r where r.owner_id = me;
  delete from public.rm_profiles p where p.id = me;
  delete from auth.users u where u.id = me;
end $$;

-- Supabase lets every signed-in person call any function in "public" unless told
-- otherwise. The inner helpers (above all rm_drop_member) must not be callable.
revoke all on function
  public.rm_touch(), public.rm_is_member(uuid), public.rm_is_admin(uuid), public.rm_shares_group(uuid),
  public.rm_can_read_video(text), public.rm_group_json(uuid), public.rm_my_groups(), public.rm_new_code(),
  public.rm_create_group(text), public.rm_join_group(text), public.rm_drop_member(uuid, uuid),
  public.rm_leave_group(uuid), public.rm_remove_member(uuid, uuid), public.rm_delete_account()
  from public, anon, authenticated;

-- the policies call these as the signed-in person
grant execute on function
  public.rm_is_member(uuid), public.rm_is_admin(uuid), public.rm_shares_group(uuid), public.rm_can_read_video(text)
  to authenticated;
-- the app calls these
grant execute on function
  public.rm_my_groups(), public.rm_create_group(text), public.rm_join_group(text),
  public.rm_leave_group(uuid), public.rm_remove_member(uuid, uuid), public.rm_delete_account()
  to authenticated;

-- ---------------------------------------------------------------- films

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rm-videos', 'rm-videos', false, 52428800, array['video/mp4', 'video/webm', 'video/quicktime'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- everyone writes only into the folder that carries their own account id
create policy rm_videos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'rm-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy rm_videos_update on storage.objects for update to authenticated
  using (bucket_id = 'rm-videos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'rm-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy rm_videos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'rm-videos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy rm_videos_read on storage.objects for select to authenticated
  using (
    bucket_id = 'rm-videos'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.rm_can_read_video(name))
  );
