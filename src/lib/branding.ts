import { supabase } from "./supabase";

const KEY = "cover_image_url";

export async function getCoverUrl(): Promise<string | null> {
  const { data } = await supabase.from("app_settings").select("value").eq("key", KEY).maybeSingle();
  const v = data?.value;
  return typeof v === "string" && v ? v : null;
}

/** Admin only (enforced by RLS + storage policies). Uploads under a fresh name
 *  so browsers/CDN never serve a stale cached cover. */
export async function uploadCover(file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `cover-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from("branding")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const url = supabase.storage.from("branding").getPublicUrl(path).data.publicUrl;
  await setCoverUrl(url);
  return url;
}

export async function setCoverUrl(url: string | null): Promise<void> {
  const { error } = await supabase
    .from("app_settings")
    .upsert({ key: KEY, value: url ?? "", updated_at: new Date().toISOString() });
  if (error) throw error;
}
