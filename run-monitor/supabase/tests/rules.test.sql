-- Who may see, change and delete what. Run by supabase/tests/run.sh against a
-- throwaway local database; every line prints "ok" or stops with TEST FAILED.

\set ON_ERROR_STOP 1
\set alice '00000000-0000-4000-8000-00000000000a'
\set bob   '00000000-0000-4000-8000-00000000000b'
\set carol '00000000-0000-4000-8000-00000000000c'
\set other '00000000-0000-4000-8000-00000000000d'
\set r1 '10000000-0000-4000-8000-000000000001'
\set r2 '10000000-0000-4000-8000-000000000002'
\set r3 '10000000-0000-4000-8000-000000000003'

insert into auth.users (id, email) values
  (:'alice', 'alice@nutzer.run-monitor.example'),
  (:'bob',   'bob@nutzer.run-monitor.example'),
  (:'carol', 'carol@nutzer.run-monitor.example'),
  (:'other', 'someone@nutzer.app-ich.example');

-- ---------- profiles
set role authenticated;
select set_config('request.jwt.claim.sub', :'alice', false);
insert into public.rm_profiles (id, name) values (:'alice', 'Alice');
select test.refused(format('insert into public.rm_profiles (id, name) values (%L, %L)', :'bob', 'Fake Bob'), 'nobody writes another person''s profile');
select set_config('request.jwt.claim.sub', :'bob', false);
insert into public.rm_profiles (id, name) values (:'bob', 'Bob');
select set_config('request.jwt.claim.sub', :'carol', false);
insert into public.rm_profiles (id, name) values (:'carol', 'Carol');
select test.ok((select count(*) from public.rm_profiles) = 1, 'without a shared group only the own profile is visible');

-- ---------- groups
select set_config('request.jwt.claim.sub', :'alice', false);
select public.rm_create_group('  Kanu Club  ') as g \gset
select (:'g'::jsonb ->> 'id') as gid, (:'g'::jsonb ->> 'code') as code \gset
select test.ok(:'g'::jsonb ->> 'name' = 'Kanu Club', 'group name is trimmed');
select test.ok(:'code' ~ '^[A-HJ-NP-Z2-9]{6}$', 'code has six unambiguous characters');
select test.ok(:'g'::jsonb -> 'members' -> 0 ->> 'role' = 'admin', 'the founder manages the group');

select set_config('request.jwt.claim.sub', :'bob', false);
select test.ok((select count(*) from public.rm_groups) = 0, 'a group is invisible before joining');
select test.refused('select public.rm_join_group(''ZZZZZZ'')', 'a wrong code is refused');
select public.rm_join_group(lower(:'code')) as joined \gset
select test.ok(jsonb_array_length(:'joined'::jsonb -> 'members') = 2, 'joining with the code works, in any letter case');
select test.ok((select count(*) from public.rm_profiles) = 2, 'members see each other''s names');
select test.ok(jsonb_array_length(public.rm_my_groups()) = 1, 'the group shows up in the member''s list');

select test.refused(format('insert into public.rm_members (group_id, user_id) values (%L, %L)', :'gid', :'carol'), 'no direct writes to memberships');
select test.refused(format('update public.rm_members set role = ''admin'' where user_id = %L', :'bob'), 'nobody makes themselves admin');
select test.refused(format('update public.rm_groups set name = ''x'' where id = %L', :'gid'), 'no direct writes to groups');
select test.refused(format('select public.rm_drop_member(%L, %L)', :'gid', :'alice'), 'the inner helper cannot be called from outside');
select test.refused(format('select public.rm_group_json(%L)', :'gid'), 'group details only through the own list');
select test.refused(format('select public.rm_remove_member(%L, %L)', :'gid', :'alice'), 'only an admin removes people');

select set_config('request.jwt.claim.sub', :'carol', false);
select test.ok((select count(*) from public.rm_members) = 0, 'memberships are invisible from outside');
select test.ok(jsonb_array_length(public.rm_my_groups()) = 0, 'no groups for someone who is in none');

-- ---------- runs
select set_config('request.jwt.claim.sub', :'alice', false);
insert into public.rm_runs (id, owner_id, group_id, athlete, recorded_at, duration_ms, start_ms, finish_ms, marks)
values (:'r1', :'alice', :'gid', 'Lena', now(), 100000, 4000, 98000, '[{"id":"m1","type":"pen2","t":30000}]');
insert into public.rm_runs (id, owner_id, athlete, recorded_at) values (:'r2', :'alice', 'privat', now());
select updated_at as r1_first from public.rm_runs where id = :'r1' \gset

select test.refused(format('insert into public.rm_runs (id, owner_id, recorded_at) values (gen_random_uuid(), %L, now())', :'bob'), 'no run in someone else''s name');
select test.refused(format('update public.rm_runs set video_path = %L where id = %L', :'bob' || '/x.mp4', :'r1'), 'a film path outside the own folder is refused');

select set_config('request.jwt.claim.sub', :'bob', false);
select test.ok((select count(*) from public.rm_runs) = 1, 'a member sees the shared run, not the private one');
select test.ok(test.count(format('update public.rm_runs set athlete = ''hacked'' where id = %L', :'r1')) = 0, 'a member cannot change someone else''s run');
select test.ok(test.count(format('delete from public.rm_runs where id = %L', :'r1')) = 0, 'a member cannot delete someone else''s run');
select test.refused(
  format('insert into public.rm_runs (id, owner_id, recorded_at) values (%L, %L, now()) on conflict (id) do update set athlete = ''hacked''', :'r1', :'bob'),
  'overwriting someone else''s run by its id is refused');

select set_config('request.jwt.claim.sub', :'carol', false);
select test.ok((select count(*) from public.rm_runs) = 0, 'outsiders see no runs');
select test.refused(
  format('insert into public.rm_runs (id, owner_id, group_id, recorded_at) values (%L, %L, %L, now())', :'r3', :'carol', :'gid'),
  'no sharing into a group one is not in');

select set_config('request.jwt.claim.sub', :'alice', false);
select pg_sleep(0.01);
update public.rm_runs set athlete = 'Lena M.', owner_id = :'bob', updated_at = '2000-01-01' where id = :'r1';
select test.ok((select owner_id from public.rm_runs where id = :'r1') = :'alice', 'the owner of a run never changes');
select test.ok((select updated_at from public.rm_runs where id = :'r1') > :'r1_first'::timestamptz, 'the change time is set by the database');

-- ---------- films
insert into storage.objects (bucket_id, name, owner) values ('rm-videos', :'alice' || '/' || :'r1' || '.mp4', :'alice');
insert into storage.objects (bucket_id, name, owner) values ('rm-videos', :'alice' || '/' || :'r2' || '.mp4', :'alice');
update public.rm_runs set video_path = :'alice' || '/' || :'r1' || '.mp4' where id = :'r1';
update public.rm_runs set video_path = :'alice' || '/' || :'r2' || '.mp4' where id = :'r2';
select test.ok((select count(*) from storage.objects) = 2, 'the owner reads the own films');

select set_config('request.jwt.claim.sub', :'bob', false);
select test.ok((select count(*) from storage.objects) = 1, 'a member reads the film of the shared run only');
select test.refused(format('insert into storage.objects (bucket_id, name) values (''rm-videos'', %L)', :'alice' || '/evil.mp4'), 'no upload into someone else''s folder');
select test.ok(test.count('delete from storage.objects') = 0, 'a member cannot delete someone else''s film');
select test.ok(test.count('update storage.objects set name = name || ''x''') = 0, 'a member cannot overwrite someone else''s film');

select set_config('request.jwt.claim.sub', :'carol', false);
select test.ok((select count(*) from storage.objects) = 0, 'outsiders read no films');

reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select test.refused('select count(*) from public.rm_runs', 'not signed in: no runs');
select test.refused('select public.rm_my_groups()', 'not signed in: no functions');
select test.ok((select count(*) from storage.objects) = 0, 'not signed in: no films');
reset role;

-- ---------- leaving, removing
set role authenticated;
select set_config('request.jwt.claim.sub', :'bob', false);
insert into public.rm_runs (id, owner_id, group_id, athlete, recorded_at) values (:'r3', :'bob', :'gid', 'Bob', now());
select public.rm_leave_group(:'gid');
select test.ok((select group_id from public.rm_runs where id = :'r3') is null, 'leaving takes the own runs out of the group');
select test.ok((select count(*) from public.rm_runs) = 1, 'after leaving, the group''s runs are gone from view');
select test.ok((select count(*) from storage.objects) = 0, 'after leaving, the group''s films cannot be read');

select set_config('request.jwt.claim.sub', :'carol', false);
select public.rm_join_group(:'code');
select set_config('request.jwt.claim.sub', :'alice', false);
select public.rm_remove_member(:'gid', :'carol');
select test.ok(jsonb_array_length(public.rm_my_groups() -> 0 -> 'members') = 1, 'an admin removes a member');

select set_config('request.jwt.claim.sub', :'carol', false);
select public.rm_join_group(:'code');
select set_config('request.jwt.claim.sub', :'alice', false);
select public.rm_leave_group(:'gid');
select set_config('request.jwt.claim.sub', :'carol', false);
select test.ok(public.rm_my_groups() -> 0 -> 'members' -> 0 ->> 'role' = 'admin', 'when the admin leaves, the next member takes over');
select public.rm_leave_group(:'gid');
reset role;
select test.ok((select count(*) from public.rm_groups) = 0, 'a group without people is removed');
select test.ok((select count(*) from public.rm_runs where group_id is not null) = 0, 'and its runs are private again');

-- ---------- deleting the account
set role authenticated;
select set_config('request.jwt.claim.sub', :'other', false);
select test.refused('select public.rm_delete_account()', 'an account of another app cannot be deleted here');
select set_config('request.jwt.claim.sub', :'alice', false);
select public.rm_delete_account();
reset role;
select test.ok((select count(*) from auth.users where id = :'alice') = 0, 'the account is gone');
select test.ok((select count(*) from public.rm_runs where owner_id = :'alice') = 0, 'and its runs with it');
select test.ok((select count(*) from auth.users) = 3, 'nobody else was touched');

\echo ALL RULES HOLD
