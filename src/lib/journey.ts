import { supabase } from "./supabase";
import type { BookStatus } from "./books";

/** Map of book_slug -> status for a user. A slug absent from the map is "pending". */
export type ProgressMap = Record<string, "reading" | "read">;

export async function loadProgress(userId: string): Promise<ProgressMap> {
  const { data } = await supabase
    .from("book_progress")
    .select("book_slug, status")
    .eq("user_id", userId);
  const map: ProgressMap = {};
  for (const row of data ?? []) map[row.book_slug] = row.status as "reading" | "read";
  return map;
}

/** Set a book's status. "pending" deletes the row (absence = not started). */
export async function setBookStatus(
  userId: string,
  slug: string,
  status: BookStatus
): Promise<void> {
  if (status === "pending") {
    const { error } = await supabase
      .from("book_progress")
      .delete()
      .eq("user_id", userId)
      .eq("book_slug", slug);
    if (error) throw error;
    return;
  }
  const { error } = await supabase
    .from("book_progress")
    .upsert(
      { user_id: userId, book_slug: slug, status, updated_at: new Date().toISOString() },
      { onConflict: "user_id,book_slug" }
    );
  if (error) throw error;
}

/** A book's status from the map; absent = "pending". */
export function statusOf(progress: ProgressMap, slug: string): BookStatus {
  return progress[slug] ?? "pending";
}

/** Tap-to-advance cycle: pending → reading → read → pending. */
export function nextStatus(s: BookStatus): BookStatus {
  return s === "pending" ? "reading" : s === "reading" ? "read" : "pending";
}
