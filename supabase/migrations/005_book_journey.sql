-- 005: Book reading journey — a devotee's milestones through Srila Prabhupada's books.
--   One row per (user, book) the devotee has started. Absence of a row = "not
--   started" (pending), mirroring the daily_records "missing row = no entry" model.
--   The book list itself is a fixed canon held in the app (src/lib/books.ts), so
--   we store only the devotee's status against a stable book slug.

create table if not exists public.book_progress (
  user_id     uuid not null references auth.users (id) on delete cascade,
  book_slug   text not null,
  status      text not null check (status in ('reading', 'read')),
  updated_at  timestamptz not null default now(),
  primary key (user_id, book_slug)
);
create index if not exists book_progress_user_idx on public.book_progress (user_id);

drop trigger if exists book_progress_touch on public.book_progress;
create trigger book_progress_touch before update on public.book_progress
  for each row execute function public.touch_updated_at();

alter table public.book_progress enable row level security;

-- Owner has full control over their own journey.
drop policy if exists "book_progress_own" on public.book_progress;
create policy "book_progress_own" on public.book_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Coordinators/admins may read the journey of users they're authorized to view
-- (same helper used for records/targets in migration 002).
drop policy if exists "book_progress_view_authorized" on public.book_progress;
create policy "book_progress_view_authorized" on public.book_progress
  for select using (public.can_view_user(user_id));
