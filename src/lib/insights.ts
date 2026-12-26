import { type DayTotals, metJapaTarget, resolveTarget } from "./stats";
import type { Target } from "./types";

/** How a devotee is doing over a period, for coordinator/admin reports. */
export type Standing = "exemplary" | "good" | "steady" | "attention";

export interface Insight {
  standing: Standing;
  /** Days that counted: past days, plus today only once it's recorded. */
  daysCounted: number;
  daysRecorded: number;
  japaMet: number;
  /** Days with japa, reading and hearing targets all met. */
  allMet: number;
  /** Unrecorded days in a row at the end of the counted days. */
  missedInARow: number;
  /** Short English reason for the label. */
  reason: string;
}

/**
 * Classify a devotee over `days` (e.g. one week).
 *   • exemplary — every target met on every counted day (needs ≥ 3 days)
 *   • good      — japa target met on ≥ 70% of counted days
 *   • attention — nothing recorded, ≥ 3 days missed in a row, or japa met on
 *                 < 50% of counted days (ratio rule needs ≥ 3 days)
 *   • steady    — everything else
 * Future days never count, and today counts only once it's recorded, so an
 * early-morning check doesn't flag everyone.
 */
export function classifyPeriod(
  days: string[],
  byDate: Map<string, DayTotals>,
  targets: Target[],
  today: string
): Insight {
  const counted = days.filter((d) => d < today || (d === today && byDate.has(d)));
  const n = counted.length;

  let daysRecorded = 0,
    japaMet = 0,
    allMet = 0;
  for (const d of counted) {
    const t = byDate.get(d);
    if (!t) continue;
    daysRecorded++;
    const target = resolveTarget(d, targets);
    const japa = metJapaTarget(t.rounds, target.japa_rounds);
    if (japa) japaMet++;
    if (japa && t.reading_minutes >= target.reading_minutes && t.hearing_minutes >= target.hearing_minutes) allMet++;
  }

  let missedInARow = 0;
  for (let i = counted.length - 1; i >= 0 && !byDate.has(counted[i]); i--) missedInARow++;

  const base = { daysCounted: n, daysRecorded, japaMet, allMet, missedInARow };

  if (n === 0) return { ...base, standing: "steady", reason: "Week just started" };
  if (daysRecorded === 0 && n >= 2) return { ...base, standing: "attention", reason: "No entries this week" };
  if (missedInARow >= 3) return { ...base, standing: "attention", reason: `No entry for ${missedInARow} days` };
  if (n >= 3 && japaMet / n < 0.5) {
    return { ...base, standing: "attention", reason: `Japa target met on ${japaMet} of ${n} days` };
  }
  if (n >= 3 && allMet === n) return { ...base, standing: "exemplary", reason: "Every target met, every day" };
  if (japaMet / n >= 0.7) return { ...base, standing: "good", reason: `Japa target met on ${japaMet} of ${n} days` };
  return { ...base, standing: "steady", reason: `Japa target met on ${japaMet} of ${n} days` };
}
