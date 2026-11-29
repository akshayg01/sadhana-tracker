-- 004: WhatsApp reporting number + congregation cover photo
--   • profiles.report_whatsapp — the number a devotee sends their daily sadhana to
--     (self-editable; not covered by the privilege guard, which is intended)
--   • public storage bucket "branding" for the cover photo; admin-only writes
--   • app_settings key "cover_image_url" holds the current cover URL

alter table public.profiles
  add column if not exists report_whatsapp text;

insert into storage.buckets (id, name, public)
values ('branding', 'branding', true)
on conflict (id) do nothing;

drop policy if exists "branding_public_read" on storage.objects;
create policy "branding_public_read" on storage.objects
  for select using (bucket_id = 'branding');

drop policy if exists "branding_admin_insert" on storage.objects;
create policy "branding_admin_insert" on storage.objects
  for insert with check (bucket_id = 'branding' and public.is_admin());

drop policy if exists "branding_admin_update" on storage.objects;
create policy "branding_admin_update" on storage.objects
  for update using (bucket_id = 'branding' and public.is_admin());

drop policy if exists "branding_admin_delete" on storage.objects;
create policy "branding_admin_delete" on storage.objects
  for delete using (bucket_id = 'branding' and public.is_admin());
