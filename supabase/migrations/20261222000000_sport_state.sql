-- Linie (the sport app, the project's second page at /sport/): the person's own document.
-- Everything she enters in Linie is one document: her profile, the season plan (phases, camps and breaks),
-- her races with goals and results, the trainings she planned or noted herself, and her own notes on the
-- trainings that come from the training platform. It lives on her device first; with an account it is
-- mirrored here, one row per person, so a second device and a new phone have it too.
-- - The app merges two copies entry by entry before it writes (each entry carries its own change time, a
--   deleted entry stays as a tombstone for 90 days): the row always holds the whole merged document.
--   src/sport/lib/merge.ts is the source of truth for its shape; the database only checks that it is a
--   JSON object of a sane size.
-- - What comes from the training platform is NOT in here: completed trainings stay in nolio_trainings, the
--   coach's plan in events (source 'nolio'), recovery in whoop_days. Linie only reads those.
-- - Row Level Security like the other tables: each person reads and writes only her own row. The explicit
--   grants keep the table away from visitors without a login and reachable for the person, also on a
--   project that no longer hands out rights on new tables by default.
-- - Goes with the account: the row is deleted with the user (on delete cascade).
-- Until this migration is deployed Linie keeps the document on the device only (the app treats the
-- missing table as "no storage yet" and asks again later).
-- Written to run again without harm.

create table if not exists public.sport_state (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  doc jsonb not null default '{}'::jsonb,                     -- SportDoc (src/sport/lib/types.ts)
  updated_at timestamptz not null default now(),              -- last write (trigger below)
  -- an object, and under 2 MB as text: years of trainings fit many times over, a runaway client does not
  constraint sport_state_doc_check check (jsonb_typeof(doc) = 'object' and octet_length(doc::text) < 2097152)
);
comment on table public.sport_state is
  'Linie (sport app): one document per person with her season plan, races, own trainings and notes. Merged on the client, mirrored here.';

alter table public.sport_state enable row level security;
drop policy if exists "own sport state" on public.sport_state;
create policy "own sport state" on public.sport_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- table privileges: nothing for visitors without a login; the person reads, writes and may delete her row
revoke all on public.sport_state from anon, authenticated;
grant select, insert, update, delete on public.sport_state to authenticated;

drop trigger if exists sport_state_touch on public.sport_state;
create trigger sport_state_touch before update on public.sport_state
  for each row execute function public.touch_updated_at();
