-- 011: Default group + requests to join a group.
--   • groups.is_default — exactly one group (seeded as "General") that every new
--     devotee lands in. It can't be deleted; deleting another group moves its
--     members here instead of leaving them ungrouped.
--   • group_join_requests — a devotee asks to join a group; a coordinator of that
--     group (or an admin) approves or rejects. Approval moves the devotee.
--   • All membership changes go through SECURITY DEFINER functions that set a
--     transaction-local flag, which enforce_profile_privileges honours. Devotees
--     still can't change their own group_id directly.

-- ─────────────────────────────────────────────────────────────────────────────
-- Default group
-- ─────────────────────────────────────────────────────────────────────────────
alter table public.groups
  add column if not exists is_default boolean not null default false;

create unique index if not exists groups_one_default
  on public.groups (is_default) where is_default;

-- Reuse an existing "General" group if there is one, otherwise create it.
update public.groups set is_default = true
where name = 'General' and not exists (select 1 from public.groups where is_default);

insert into public.groups (name, is_default)
select 'General', true
where not exists (select 1 from public.groups where is_default);

create or replace function public.default_group_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.groups where is_default limit 1;
$$;

-- Let trusted functions below change group_id for any user.
create or replace function public.enforce_profile_privileges()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if coalesce(current_setting('app.group_change', true), '') = 'on' then
    -- group_id may change here; role/active stay admin-only
    if not public.is_admin() then
      new.role   := old.role;
      new.active := old.active;
    end if;
    return new;
  end if;
  if not public.is_admin() then
    new.role     := old.role;
    new.active   := old.active;
    new.group_id := old.group_id;
  end if;
  return new;
end; $$;

-- New sign-ups land in the default group.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, full_name, group_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', new.email),
    public.default_group_id()
  )
  on conflict (user_id) do nothing;
  return new;
end; $$;

-- Existing ungrouped devotees join the default group too.
update public.profiles set group_id = public.default_group_id() where group_id is null;

-- Deleting a group moves its members to the default group; the default group
-- itself can't be deleted.
create or replace function public.before_group_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.is_default then
    raise exception 'The default group cannot be deleted';
  end if;
  perform set_config('app.group_change', 'on', true);
  update public.profiles set group_id = public.default_group_id() where group_id = old.id;
  return old;
end; $$;

drop trigger if exists groups_before_delete on public.groups;
create trigger groups_before_delete before delete on public.groups
  for each row execute function public.before_group_delete();

-- ─────────────────────────────────────────────────────────────────────────────
-- Join requests
-- ─────────────────────────────────────────────────────────────────────────────
create table if not exists public.group_join_requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  group_id    uuid not null references public.groups (id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz not null default now(),
  decided_by  uuid references auth.users (id) on delete set null,
  decided_at  timestamptz
);

-- One open request per devotee at a time.
create unique index if not exists group_join_requests_one_pending
  on public.group_join_requests (user_id) where status = 'pending';

alter table public.group_join_requests enable row level security;

-- A devotee sees their own requests and may withdraw a pending one. Creating and
-- deciding go through the functions below.
drop policy if exists "gjr_select_own_or_admin" on public.group_join_requests;
create policy "gjr_select_own_or_admin" on public.group_join_requests
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "gjr_delete_own_pending" on public.group_join_requests;
create policy "gjr_delete_own_pending" on public.group_join_requests
  for delete using (user_id = auth.uid() and status = 'pending');

-- Ask to join a group (replaces any open request).
create or replace function public.request_group_join(gid uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  rid uuid;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if not exists (select 1 from public.groups where id = gid and not is_default) then
    raise exception 'Unknown group';
  end if;
  if exists (select 1 from public.profiles where user_id = auth.uid() and group_id = gid) then
    raise exception 'Already in this group';
  end if;
  delete from public.group_join_requests where user_id = auth.uid() and status = 'pending';
  insert into public.group_join_requests (user_id, group_id) values (auth.uid(), gid) returning id into rid;
  return rid;
end; $$;

-- Can the caller decide requests for this group?
create or replace function public.can_manage_group(gid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or exists (select 1 from public.coordinator_groups cg where cg.group_id = gid and cg.coordinator_id = auth.uid());
$$;

-- Approve or reject. Approval moves the devotee into the group.
create or replace function public.decide_group_join(rid uuid, approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  req public.group_join_requests%rowtype;
begin
  select * into req from public.group_join_requests where id = rid and status = 'pending' for update;
  if not found then
    raise exception 'Request not found or already decided';
  end if;
  if not public.can_manage_group(req.group_id) then
    raise exception 'Not allowed';
  end if;

  update public.group_join_requests
  set status = case when approve then 'approved' else 'rejected' end,
      decided_by = auth.uid(),
      decided_at = now()
  where id = rid;

  if approve then
    perform set_config('app.group_change', 'on', true);
    update public.profiles set group_id = req.group_id where user_id = req.user_id;
  end if;

  insert into public.audit_log (actor_id, action, target_user_id, detail)
  values (
    auth.uid(),
    case when approve then 'approve_group_join' else 'reject_group_join' end,
    req.user_id,
    jsonb_build_object('group_id', req.group_id)
  );
end; $$;

-- Pending requests the caller may decide, with names for display.
create or replace function public.pending_group_joins()
returns table (
  id uuid, user_id uuid, full_name text, email text,
  current_group text, group_id uuid, group_name text, created_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select r.id, r.user_id, p.full_name, p.email, cur.name, r.group_id, g.name, r.created_at
  from public.group_join_requests r
  join public.groups g on g.id = r.group_id
  left join public.profiles p on p.user_id = r.user_id
  left join public.groups cur on cur.id = p.group_id
  where r.status = 'pending' and public.can_manage_group(r.group_id)
  order by r.created_at;
$$;

-- ─────────────────────────────────────────────────────────────────────────────
-- Directory: the default group holds everyone, so its devotee list is only for
-- admins and its coordinators — other members see just the coordinators.
-- ─────────────────────────────────────────────────────────────────────────────
create or replace function public.group_directory(gid uuid)
returns table (user_id uuid, full_name text, is_coordinator boolean)
language sql stable security definer set search_path = public as $$
  select u.user_id, max(u.full_name) as full_name, bool_or(u.is_coord) as is_coordinator
  from (
    select p.user_id, p.full_name, false as is_coord
    from public.profiles p
    where p.group_id = gid and p.active
      and (
        not exists (select 1 from public.groups g where g.id = gid and g.is_default)
        or public.can_manage_group(gid)
      )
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
