import { describe, expect, it } from "vitest";
import { classifyPeriod } from "./insights";
import type { DayTotals } from "./stats";
import type { Target } from "./types";

const WEEK = ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"];
const TARGETS: Target[] = [
  { id: "t", user_id: null, japa_rounds: 16, reading_minutes: 30, hearing_minutes: 30, effective_from: "2026-01-01" } as Target,
];

function days(entries: Record<string, [number, number, number]>): Map<string, DayTotals> {
  const m = new Map<string, DayTotals>();
  for (const [d, [rounds, reading_minutes, hearing_minutes]] of Object.entries(entries)) {
    m.set(d, { record_date: d, rounds, reading_minutes, hearing_minutes });
  }
  return m;
}
const full: [number, number, number] = [16, 30, 30];
const japaOnly: [number, number, number] = [16, 0, 0];
const low: [number, number, number] = [4, 0, 0];

describe("classifyPeriod", () => {
  it("exemplary when every target is met on every counted day", () => {
    const m = days({ "2026-12-21": full, "2026-12-22": full, "2026-12-23": full, "2026-12-24": full, "2026-12-25": full });
    expect(classifyPeriod(WEEK, m, TARGETS, "2026-12-26").standing).toBe("exemplary");
  });

  it("doesn't count today until it's recorded, nor future days", () => {
    const m = days({ "2026-12-21": full, "2026-12-22": full, "2026-12-23": full });
    const r = classifyPeriod(WEEK, m, TARGETS, "2026-12-24");
    expect(r.daysCounted).toBe(3);
    expect(r.standing).toBe("exemplary");
  });

  it("good when japa is met on most days but not every target", () => {
    const m = days({ "2026-12-21": japaOnly, "2026-12-22": japaOnly, "2026-12-23": japaOnly, "2026-12-24": low, "2026-12-25": japaOnly });
    expect(classifyPeriod(WEEK, m, TARGETS, "2026-12-26").standing).toBe("good");
  });

  it("attention when nothing is recorded", () => {
    const r = classifyPeriod(WEEK, new Map(), TARGETS, "2026-12-24");
    expect(r.standing).toBe("attention");
    expect(r.reason).toBe("No entries this week");
  });

  it("attention after three missed days in a row", () => {
    const m = days({ "2026-12-21": full, "2026-12-22": full });
    const r = classifyPeriod(WEEK, m, TARGETS, "2026-12-26");
    expect(r.standing).toBe("attention");
    expect(r.missedInARow).toBe(3);
  });

  it("attention when japa is met on fewer than half the days", () => {
    const m = days({ "2026-12-21": low, "2026-12-22": low, "2026-12-23": full, "2026-12-24": low, "2026-12-25": low });
    expect(classifyPeriod(WEEK, m, TARGETS, "2026-12-26").standing).toBe("attention");
  });

  it("steady in between, and on day one of the week", () => {
    const m = days({ "2026-12-21": full, "2026-12-22": low, "2026-12-23": full, "2026-12-24": low, "2026-12-25": japaOnly });
    expect(classifyPeriod(WEEK, m, TARGETS, "2026-12-26").standing).toBe("steady");
    expect(classifyPeriod(WEEK, new Map(), TARGETS, "2026-12-21").standing).toBe("steady");
  });

  it("past weeks count all seven days", () => {
    const m = days(Object.fromEntries(WEEK.map((d) => [d, full])));
    const r = classifyPeriod(WEEK, m, TARGETS, "2027-01-10");
    expect(r.daysCounted).toBe(7);
    expect(r.standing).toBe("exemplary");
  });
});
