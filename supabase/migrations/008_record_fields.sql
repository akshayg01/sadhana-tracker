-- 008: choose which items the daily form asks for + japa finish time.
--   • groups.record_fields   — the group's defaults, set by its coordinator
--   • profiles.record_fields — a devotee's own choices, which win over the group's
--     Both hold only the differences, e.g. {"studies": true}. A missing key means
--     "inherit": devotee → group → app default (src/lib/recordFields.ts).
--   • daily_records.japa_finish_time — when the day's 16 rounds were finished
--     (HH:MM, local wall-clock, stored as text like wake_time / sleep_time)
-- No new policies: 001 lets a devotee update their own profile, and 006 lets
-- coordinators update their authorized groups.

alter table public.groups
  add column if not exists record_fields jsonb not null default '{}'::jsonb;

alter table public.profiles
  add column if not exists record_fields jsonb not null default '{}'::jsonb;

alter table public.daily_records
  add column if not exists japa_finish_time text;
