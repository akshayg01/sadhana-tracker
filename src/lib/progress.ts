import { supabase } from "./supabase";
import type { DayTotals } from "./stats";
import type { Target } from "./types";

/** Daily totals for a user over an inclusive date range, keyed by date. */
export async function fetchTotals(
  userId: string,
  fromDate: string,
  toDate: string
): Promise<Map<string, DayTotals>> {
  const { data, error } = await supabase
    .from("daily_totals")
    .select("record_date, rounds, reading_minutes, hearing_minutes")
    .eq("user_id", userId)
    .gte("record_date", fromDate)
    .lte("record_date", toDate);

  if (error) throw error;
  const map = new Map<string, DayTotals>();
  for (const row of data ?? []) map.set(row.record_date, row as DayTotals);
  return map;
}

/** Targets that can apply to a user: their own, their group's (group_id set) and
 *  the congregation-recommended ones. Pass a null userId to leave out personal ones. */
export async function fetchTargets(userId: string | null, groupId: string | null): Promise<Target[]> {
  const base = supabase.from("targets").select("*");
  const [own, group] = await Promise.all([
    userId ? base.or(`user_id.eq.${userId},user_id.is.null`) : base.is("user_id", null),
    fetchGroupTargets(groupId),
  ]);
  if (own.error) throw own.error;
  return [...((own.data ?? []) as Target[]), ...group];
}

/** A group's own targets. */
export async function fetchGroupTargets(groupId: string | null): Promise<Target[]> {
  if (!groupId) return [];
  const { data, error } = await supabase.from("group_targets").select("*").eq("group_id", groupId);
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, user_id: null }) as Target);
}
