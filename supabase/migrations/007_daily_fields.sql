-- Extra daily-tracking fields on daily_records.
-- Adds the devotee's day-shape around the existing japa/reading/hearing/reflection:
--   • wake_time  — when they rose (HH:MM, local wall-clock, stored as text)
--   • services   — devotional services done that day, if any (free text)
--   • studies    — school/college studies, if any (free text)
--   • sleep_time — when they went to bed (HH:MM, local wall-clock, stored as text)
-- Times are stored as plain text to match the HTML time input ("HH:MM") and the
-- app's local-wall-clock philosophy — no UTC/timezone conversion ever applied.
-- All are nullable; a null/blank value simply means "not recorded".

alter table public.daily_records
  add column if not exists wake_time  text,
  add column if not exists services   text,
  add column if not exists studies    text,
  add column if not exists sleep_time text;
