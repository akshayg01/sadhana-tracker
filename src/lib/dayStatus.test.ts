import { describe, expect, it } from "vitest";
import { reminderBodies, remaining, targetForForm } from "./dayStatus";
import { resolveFields } from "./recordFields";

const target = { japa_rounds: 16, reading_minutes: 30, hearing_minutes: 30 };
const T = "2026-12-26";

describe("remaining", () => {
  it("subtracts what's done and never goes negative", () => {
    expect(remaining(target, { japa_rounds: 12, reading_minutes: 45, hearing_minutes: 0 })).toEqual({
      japa_rounds: 4, reading_minutes: 0, hearing_minutes: 30,
    });
    expect(remaining(target, null)).toEqual(target);
  });
});

describe("targetForForm", () => {
  it("drops targets for hidden items", () => {
    expect(targetForForm(target, resolveFields({ reading: false }))).toEqual({ ...target, reading_minutes: 0 });
  });
});

describe("reminderBodies", () => {
  it("lists only what's pending today", () => {
    const done = { japa_rounds: 16, reading_minutes: 20, hearing_minutes: 0 };
    const b = reminderBodies({ date: T, target, done }, "en", T);
    expect(b.today).toBe("Pending today: reading 10 min · hearing 30 min");
    expect(b.nothingDone).toBe("Pending today: 16 rounds · reading 30 min · hearing 30 min");
    expect(b.target).toContain("16 rounds");
  });
  it("ignores progress from an earlier day", () => {
    expect(reminderBodies({ date: "2026-12-25", target, done: target }, "en", T).today).toBeNull();
  });
  it("says so when everything is done", () => {
    expect(reminderBodies({ date: T, target, done: target }, "en", T).today).toContain("complete");
  });
  it("falls back to a general text without a target", () => {
    expect(reminderBodies(null, "en", T).nothingDone).toContain("Hare Krishna");
  });
});
