import { describe, expect, it } from "vitest";
import type { DayDraft } from "./records";
import { DEFAULT_FIELDS, resolveFields, setOverride, visibleForDay } from "./recordFields";

const day: DayDraft = {
  rounds: 16, wakeTime: "", mangalArati: "", japaFinishTime: "", guruPuja: "", services: "", studies: "",
  sleepTime: "", reflection: "", reading: [], hearing: [],
};

describe("resolveFields", () => {
  it("hides studies by default", () => {
    expect(resolveFields(null, undefined)).toEqual(DEFAULT_FIELDS);
    expect(resolveFields().studies).toBe(false);
  });
  it("lets the group change the default and the devotee override the group", () => {
    const group = { studies: true, sleep: false };
    expect(resolveFields(group, {})).toMatchObject({ studies: true, sleep: false, wake: true });
    expect(resolveFields(group, { studies: false })).toMatchObject({ studies: false, sleep: false });
  });
});

describe("setOverride", () => {
  it("stores a difference and drops it when back to the inherited value", () => {
    const inherited = resolveFields({ studies: true });
    const off = setOverride({}, inherited, "studies", false);
    expect(off).toEqual({ studies: false });
    expect(setOverride(off, inherited, "studies", true)).toEqual({});
  });
});

describe("visibleForDay", () => {
  it("still shows a hidden field that has saved data", () => {
    const settings = resolveFields({ reading: false });
    expect(visibleForDay(settings, null).studies).toBe(false);
    expect(visibleForDay(settings, day)).toEqual(settings);
    const v = visibleForDay(settings, { ...day, studies: "Maths", reading: [{ book_title: "BG", minutes: 5 }] });
    expect(v).toMatchObject({ studies: true, reading: true });
  });
});
