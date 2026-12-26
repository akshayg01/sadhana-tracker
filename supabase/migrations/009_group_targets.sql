-- 009: default target 16 rounds / 30 min reading / 30 min hearing + group targets.
--   • A new congregation-recommended target from today. Earlier days keep the
--     target that was active then.
--   • group_targets — a group's own effective-dated target, set by its coordinator.
--     Order: devotee's personal target → group → recommended. A NULL value means
--     "follow the recommended target" from that date on.
--     This is a separate table, not a column on targets, because released apps read
--     every targets row with user_id NULL as the congregation-wide target.

insert into public.targets (user_id, japa_rounds, reading_minutes, hearing_minutes, effective_from)
values (null, 16, 30, 30, (now() at time zone 'Asia/Kolkata')::date);

create table if not exists public.group_targets (
  id               uuid primary key default gen_random_uuid(),
  group_id         uuid not null references public.groups (id) on delete cascade,
  japa_rounds      integer check (japa_rounds >= 0),
  reading_minutes  integer check (reading_minutes >= 0),
  hearing_minutes  integer check (hearing_minutes >= 0),
  effective_from   date not null default current_date,
  created_at       timestamptz not null default now(),
  unique (group_id, effective_from)
);

alter table public.group_targets enable row level security;

-- Like groups: any signed-in user may read; admins manage all.
drop policy if exists "group_targets_select_all" on public.group_targets;
create policy "group_targets_select_all" on public.group_targets
  for select using (auth.uid() is not null);

drop policy if exists "group_targets_admin_all" on public.group_targets;
create policy "group_targets_admin_all" on public.group_targets
  for all using (public.is_admin()) with check (public.is_admin());

-- Coordinators set targets for their authorized groups, but can't rewrite the past
-- (one day of slack, because current_date is UTC and the app sends the local date).
drop policy if exists "group_targets_coord_insert" on public.group_targets;
create policy "group_targets_coord_insert" on public.group_targets
  for insert with check (
    effective_from >= current_date - 1
    and exists (
      select 1 from public.coordinator_groups cg
      where cg.group_id = group_targets.group_id and cg.coordinator_id = auth.uid()
    )
  );

drop policy if exists "group_targets_coord_update" on public.group_targets;
create policy "group_targets_coord_update" on public.group_targets
  for update using (
    effective_from >= current_date - 1
    and exists (
      select 1 from public.coordinator_groups cg
      where cg.group_id = group_targets.group_id and cg.coordinator_id = auth.uid()
    )
  ) with check (
    effective_from >= current_date - 1
    and exists (
      select 1 from public.coordinator_groups cg
      where cg.group_id = group_targets.group_id and cg.coordinator_id = auth.uid()
    )
  );
