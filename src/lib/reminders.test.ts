import { describe, expect, it } from "vitest";
import {
  ALL_NATIVE_IDS,
  channelIdFor,
  DEFAULT_SETTINGS,
  NATIVE_IDS,
  nativeReminders,
  rawSoundName,
  SOUNDS,
} from "./reminders";

describe("rawSoundName", () => {
  it("maps every tone to a res/raw-safe name", () => {
    for (const s of SOUNDS) {
      expect(rawSoundName(s.id)).toMatch(/^[a-z][a-z0-9_]*\.mp3$/);
    }
    expect(rawSoundName("chant-chant-chant-1")).toBe("chant_chant_chant_1.mp3");
  });

  it("falls back to the default tone for an unknown id", () => {
    expect(rawSoundName("nope")).toBe("prabhupada_message.mp3");
  });
});

describe("channelIdFor", () => {
  it("gives each tone its own channel", () => {
    const ids = new Set(SOUNDS.map((s) => channelIdFor(s.id)));
    expect(ids.size).toBe(SOUNDS.length);
  });
});

describe("nativeReminders", () => {
  const bodies = { target: "target", nothingDone: "all pending", today: null };
  const now = new Date(2026, 11, 26, 18, 0); // Saturday, 6 PM

  it("repeats enabled reminders daily when today needs no special text", () => {
    expect(nativeReminders(DEFAULT_SETTINGS, bodies, now)).toEqual([
      { id: NATIVE_IDS.eveningFirst, title: "Fill your sadhana card", body: "all pending", schedule: { on: { hour: 21, minute: 0 } } },
      { id: NATIVE_IDS.eveningSecond, title: "Last reminder — sadhana card", body: "all pending", schedule: { on: { hour: 22, minute: 0 } } },
    ]);
  });

  it("gives the morning reminder the full target", () => {
    const s = { ...DEFAULT_SETTINGS, morning: { enabled: true, time: "04:30" } };
    expect(nativeReminders(s, { ...bodies, today: "4 left" }, now)[0]).toEqual({
      id: NATIVE_IDS.morning, title: "Morning sadhana", body: "target", schedule: { on: { hour: 4, minute: 30 } },
    });
  });

  it("rings exactly once a day for four weeks, with today's pending text only today", () => {
    const s = { ...DEFAULT_SETTINGS, eveningSecond: { enabled: false, time: "22:00" } };
    const plan = nativeReminders(s, { ...bodies, today: "4 left" }, now);
    for (let d = 0; d < 34; d++) {
      const day = new Date(2026, 11, 26 + d, 21, 0);
      const hits = plan.filter(({ schedule: x }) =>
        "at" in x ? x.at.getTime() === day.getTime() : x.on.weekday === undefined || x.on.weekday === day.getDay() + 1
      );
      expect(hits.map((h) => h.body), day.toDateString()).toEqual([d === 0 ? "4 left" : "all pending"]);
    }
    expect(plan.every((p) => ALL_NATIVE_IDS.includes(p.id))).toBe(true);
    expect(new Set(ALL_NATIVE_IDS).size).toBe(ALL_NATIVE_IDS.length);
  });

  it("goes back to a daily repeat once today's time has passed", () => {
    const plan = nativeReminders(DEFAULT_SETTINGS, { ...bodies, today: "4 left" }, new Date(2026, 11, 26, 23, 0));
    expect(plan.map((p) => p.id)).toEqual([NATIVE_IDS.eveningFirst, NATIVE_IDS.eveningSecond]);
  });
});
