-- 006: Per-group photo + per-group reporting number + a group directory.
--   • groups.cover_url      — the group's own banner (falls back to the
--     congregation-wide cover in app_settings when null)
--   • groups.report_whatsapp — the number this group's devotees send their daily
--     sadhana to (set by the group's coordinator); a devotee's personal
--     profiles.report_whatsapp still overrides it.
--   • group_directory(gid)   — safe member/coordinator list for the group page
--     (names + coordinator flag only; no sadhana data, no phone/address).
--   • coordinators may update their authorized groups and write branding files.

alter table public.groups
  add column if not exists cover_url text,
  add column if not exists report_whatsapp text;

-- Coordinators can update the groups they're authorized for (admins already can
-- via groups_admin_all). Used to set the group's cover photo + reporting number.
drop policy if exists "groups_coord_update" on public.groups;
create policy "groups_coord_update" on public.groups
  for update using (
    exists (
      select 1 from public.coordinator_groups cg
      where cg.group_id = groups.id and cg.coordinator_id = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.coordinator_groups cg
      where cg.group_id = groups.id and cg.coordinator_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- group_directory — who's in a group, with only safe fields. SECURITY DEFINER so
-- it can read names without exposing the profiles table; an internal guard limits
-- callers to the group's own members, its coordinators, and admins.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.group_directory(gid uuid)
returns table (user_id uuid, full_name text, is_coordinator boolean)
language sql stable security definer set search_path = public as $$
  select u.user_id, max(u.full_name) as full_name, bool_or(u.is_coord) as is_coordinator
  from (
    select p.user_id, p.full_name, false as is_coord
    from public.profiles p
    where p.group_id = gid and p.active
    union all
    select pr.user_id, pr.full_name, true
    from public.coordinator_groups cg
    join public.profiles pr on pr.user_id = cg.coordinator_id
    where cg.group_id = gid
  ) u
  where
    public.is_admin()
    or exists (select 1 from public.profiles me where me.user_id = auth.uid() and me.group_id = gid)
    or exists (select 1 from public.coordinator_groups cg where cg.group_id = gid and cg.coordinator_id = auth.uid())
  group by u.user_id
  order by is_coordinator desc, full_name;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Branding storage: let coordinators (not just admins) upload group photos.
-- ─────────────────────────────────────────────────────────────────────────────
drop policy if exists "branding_admin_insert" on storage.objects;
drop policy if exists "branding_admin_update" on storage.objects;
drop policy if exists "branding_admin_delete" on storage.objects;

drop policy if exists "branding_staff_insert" on storage.objects;
create policy "branding_staff_insert" on storage.objects
  for insert with check (bucket_id = 'branding' and public.is_coordinator());

drop policy if exists "branding_staff_update" on storage.objects;
create policy "branding_staff_update" on storage.objects
  for update using (bucket_id = 'branding' and public.is_coordinator());

drop policy if exists "branding_staff_delete" on storage.objects;
create policy "branding_staff_delete" on storage.objects
  for delete using (bucket_id = 'branding' and public.is_coordinator());
