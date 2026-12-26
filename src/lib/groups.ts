import type { FieldOverrides } from "./recordFields";
import type { TargetValues } from "./stats";
import { supabase } from "./supabase";

export interface GroupRow {
  id: string;
  name: string;
  cover_url: string | null;
  report_whatsapp: string | null;
  /** Daily-form defaults for this group. Absent before migration 008. */
  record_fields?: FieldOverrides;
}

export interface GroupMember {
  user_id: string;
  full_name: string | null;
  is_coordinator: boolean;
}

export async function fetchGroup(id: string): Promise<GroupRow | null> {
  const { data } = await supabase
    .from("groups")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as GroupRow | null) ?? null;
}

export async function fetchGroups(): Promise<GroupRow[]> {
  const { data } = await supabase
    .from("groups")
    .select("*")
    .order("name");
  return (data as GroupRow[] | null) ?? [];
}

/** Safe member/coordinator directory for a group (names + coordinator flag). */
export async function fetchGroupDirectory(id: string): Promise<GroupMember[]> {
  const { data } = await supabase.rpc("group_directory", { gid: id });
  return (data as GroupMember[] | null) ?? [];
}

/** Upload a group's cover photo under a fresh name (cache-bust) and store its URL. */
export async function uploadGroupCover(groupId: string, file: File): Promise<string> {
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
  const path = `group-${groupId}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from("branding")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const url = supabase.storage.from("branding").getPublicUrl(path).data.publicUrl;
  await updateGroup(groupId, { cover_url: url });
  return url;
}

/** Set the group's target from `date` on; null values = follow the recommended one. */
export async function saveGroupTarget(groupId: string, date: string, values: TargetValues | null): Promise<void> {
  const { error } = await supabase.from("group_targets").upsert(
    {
      group_id: groupId,
      effective_from: date,
      ...(values ?? { japa_rounds: null, reading_minutes: null, hearing_minutes: null }),
    },
    { onConflict: "group_id,effective_from" }
  );
  if (error) throw error;
}

export async function updateGroup(
  groupId: string,
  patch: Partial<Pick<GroupRow, "cover_url" | "report_whatsapp" | "record_fields">>
): Promise<void> {
  const { error } = await supabase.from("groups").update(patch).eq("id", groupId);
  if (error) throw error;
}
