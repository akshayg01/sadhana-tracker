import { describe, expect, it } from "vitest";
import {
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
  it("schedules only enabled reminders, with stable ids and parsed times", () => {
    expect(nativeReminders(DEFAULT_SETTINGS)).toEqual([
      { id: NATIVE_IDS.eveningFirst, title: "Fill your sadhana card", hour: 21, minute: 0 },
      { id: NATIVE_IDS.eveningSecond, title: "Last reminder — sadhana card", hour: 22, minute: 0 },
    ]);
  });

  it("includes the morning reminder when turned on", () => {
    const s = { ...DEFAULT_SETTINGS, morning: { enabled: true, time: "04:30" } };
    expect(nativeReminders(s)[0]).toEqual({ id: NATIVE_IDS.morning, title: "Morning sadhana", hour: 4, minute: 30 });
  });
});
