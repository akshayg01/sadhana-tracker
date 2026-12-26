-- 010: Mangal Arati + Guru Puja attendance on the daily record.
--   'meditation' = yes, with deep meditation; 'yes'; 'no'. NULL = not answered.

alter table public.daily_records
  add column if not exists mangal_arati text check (mangal_arati in ('meditation', 'yes', 'no')),
  add column if not exists guru_puja    text check (guru_puja in ('meditation', 'yes', 'no'));
