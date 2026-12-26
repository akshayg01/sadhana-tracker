import type { FieldOverrides } from "./recordFields";
import type { TargetValues } from "./stats";
import { supabase } from "./supabase";

export interface GroupRow {
  id: string;
  name: string;
  cover_url: string | null;
  report_whatsapp: string | null;
  /** The group every new devotee starts in. Absent before migration 011. */
  is_default?: boolean;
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
  patch: Partial<Pick<GroupRow, "name" | "cover_url" | "report_whatsapp" | "record_fields">>
): Promise<void> {
  const { error } = await supabase.from("groups").update(patch).eq("id", groupId);
  if (error) throw error;
}

// ── Join requests (migration 011) ───────────────────────────────────────────

export interface JoinRequest {
  id: string;
  group_id: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

/** A request a coordinator/admin can decide, with names for display. */
export interface PendingJoin {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  current_group: string | null;
  group_id: string;
  group_name: string;
  created_at: string;
}

/** The signed-in devotee's open request, if any. */
export async function fetchMyPendingJoin(userId: string): Promise<JoinRequest | null> {
  const { data } = await supabase
    .from("group_join_requests")
    .select("id, group_id, status, created_at")
    .eq("user_id", userId)
    .eq("status", "pending")
    .maybeSingle();
  return (data as JoinRequest | null) ?? null;
}

/** Ask to join a group; replaces any open request. */
export async function requestGroupJoin(groupId: string): Promise<void> {
  const { error } = await supabase.rpc("request_group_join", { gid: groupId });
  if (error) throw error;
}

export async function cancelGroupJoin(requestId: string): Promise<void> {
  const { error } = await supabase.from("group_join_requests").delete().eq("id", requestId);
  if (error) throw error;
}

/** Requests the caller may approve: their groups' (coordinator) or all (admin). */
export async function fetchPendingJoins(): Promise<PendingJoin[]> {
  const { data, error } = await supabase.rpc("pending_group_joins");
  if (error) throw error;
  return (data as PendingJoin[] | null) ?? [];
}

export async function decideGroupJoin(requestId: string, approve: boolean): Promise<void> {
  const { error } = await supabase.rpc("decide_group_join", { rid: requestId, approve });
  if (error) throw error;
}
