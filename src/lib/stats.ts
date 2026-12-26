import { addDays, localDateKey } from "./date";
import type { Target } from "./types";

/** One day's totals (shape of the `daily_totals` view / the record screen). */
export interface DayTotals {
  record_date: string; // YYYY-MM-DD
  rounds: number;
  reading_minutes: number;
  hearing_minutes: number;
}

export interface TargetValues {
  japa_rounds: number;
  reading_minutes: number;
  hearing_minutes: number;
}

export const DEFAULT_TARGET: TargetValues = {
  japa_rounds: 16,
  reading_minutes: 30,
  hearing_minutes: 30,
};

/**
 * Effective target on `date`: personal → group → recommended → built-in default,
 * using the latest row of each kind with effective_from <= date. Historical dates
 * resolve against what was active THEN — never silently recalculated with a newer
 * target.
 */
export function resolveTarget(date: string, targets: Target[]): TargetValues {
  // Newest first; two rows for the same day → the one saved last wins.
  const order = (t: Target) => `${t.effective_from} ${t.created_at ?? ""}`;
  const latest = (scope: (t: Target) => boolean) =>
    targets
      .filter((t) => scope(t) && t.effective_from <= date)
      .sort((a, b) => order(b).localeCompare(order(a)))[0];

  const layers = [
    latest((t) => t.user_id !== null),
    latest((t) => t.user_id === null && !!t.group_id),
    latest((t) => t.user_id === null && !t.group_id),
  ];
  const pick = (k: keyof TargetValues) =>
    layers.map((l) => l?.[k]).find((v) => typeof v === "number") ?? DEFAULT_TARGET[k];

  return {
    japa_rounds: pick("japa_rounds"),
    reading_minutes: pick("reading_minutes"),
    hearing_minutes: pick("hearing_minutes"),
  };
}

/** A day "counts" toward a streak when japa rounds meet the day's japa target. */
export function metJapaTarget(rounds: number, japaTarget: number): boolean {
  return rounds >= Math.max(1, japaTarget);
}

/**
 * Current and longest streak of consecutive qualifying days.
 * Current streak is anchored to today (or yesterday, so an unlogged-but-early
 * "today" doesn't break a run).
 */
export function computeStreaks(
  totalsByDate: Map<string, DayTotals>,
  targets: Target[],
  today: string = localDateKey()
): { current: number; longest: number } {
  const qualifies = (date: string): boolean => {
    const t = totalsByDate.get(date);
    if (!t) return false;
    return metJapaTarget(t.rounds, resolveTarget(date, targets).japa_rounds);
  };

  // current streak
  let current = 0;
  let cursor = qualifies(today) ? today : addDays(today, -1);
  while (qualifies(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  // longest streak across all recorded days
  const dates = [...totalsByDate.keys()].filter(qualifies).sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of dates) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }

  return { current, longest };
}

/** Monday-start week key for a date (startsOn: 0=Sun … 1=Mon). */
export function weekStart(dateKey: string, startsOn = 1): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const delta = (dt.getDay() - startsOn + 7) % 7;
  return addDays(dateKey, -delta);
}

/** The 7 date keys of the week containing `dateKey`. */
export function weekDays(dateKey: string, startsOn = 1): string[] {
  const start = weekStart(dateKey, startsOn);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export interface RangeSummary {
  rounds: number;
  readingMinutes: number;
  hearingMinutes: number;
  daysRecorded: number;
  daysMet: number;
}

/** Aggregate totals over an inclusive list of date keys. */
export function summarizeDays(
  dateKeys: string[],
  totalsByDate: Map<string, DayTotals>,
  targets: Target[]
): RangeSummary {
  let rounds = 0,
    readingMinutes = 0,
    hearingMinutes = 0,
    daysRecorded = 0,
    daysMet = 0;

  for (const date of dateKeys) {
    const t = totalsByDate.get(date);
    if (!t) continue;
    daysRecorded++;
    rounds += t.rounds;
    readingMinutes += t.reading_minutes;
    hearingMinutes += t.hearing_minutes;
    if (metJapaTarget(t.rounds, resolveTarget(date, targets).japa_rounds)) daysMet++;
  }

  return { rounds, readingMinutes, hearingMinutes, daysRecorded, daysMet };
}
