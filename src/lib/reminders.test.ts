import { describe, expect, it } from "vitest";
import { parseAuthCallback } from "./authCallback";
import { DEFAULT_SETTINGS, parseTime, rawSoundName, reminderItems, SOUNDS } from "./reminders";

describe("reminderItems", () => {
  it("returns only enabled reminders, with their times", () => {
    expect(reminderItems(DEFAULT_SETTINGS).map((r) => [r.id, r.time])).toEqual([
      [2, "21:00"],
      [3, "22:00"],
    ]);
  });

  it("gives every reminder a distinct stable id", () => {
    const all = reminderItems({
      ...DEFAULT_SETTINGS,
      morning: { enabled: true, time: "04:30" },
    });
    expect(all.map((r) => r.id)).toEqual([1, 2, 3]);
  });

  it("is empty when everything is off", () => {
    const off = { enabled: false, time: "21:00" };
    expect(reminderItems({ ...DEFAULT_SETTINGS, eveningFirst: off, eveningSecond: off })).toEqual([]);
  });
});

describe("parseTime", () => {
  it("parses HH:MM", () => {
    expect(parseTime("05:00")).toEqual({ hour: 5, minute: 0 });
    expect(parseTime("21:45")).toEqual({ hour: 21, minute: 45 });
  });

  it("rejects empty or out-of-range times", () => {
    expect(parseTime("")).toBeNull();
    expect(parseTime("24:00")).toBeNull();
    expect(parseTime("12:60")).toBeNull();
  });
});

describe("rawSoundName", () => {
  it("maps every catalog sound to a valid Android resource name", () => {
    for (const s of SOUNDS) expect(rawSoundName(s.id)).toMatch(/^[a-z][a-z0-9_]*$/);
    expect(rawSoundName("prabhupada-message")).toBe("prabhupada_message");
  });

  it("falls back to the default sound for an unknown id", () => {
    expect(rawSoundName("gone")).toBe("prabhupada_message");
  });
});

describe("parseAuthCallback", () => {
  it("reads a PKCE code from the query string", () => {
    expect(parseAuthCallback("com.aalprep.sadhana://auth-callback?code=abc123").code).toBe("abc123");
  });

  it("reads implicit-flow tokens from the fragment", () => {
    const cb = parseAuthCallback("com.aalprep.sadhana://auth-callback#access_token=at&refresh_token=rt&expires_in=3600");
    expect(cb.accessToken).toBe("at");
    expect(cb.refreshToken).toBe("rt");
  });

  it("reads an error description", () => {
    const cb = parseAuthCallback("com.aalprep.sadhana://auth-callback?error=access_denied&error_description=User+cancelled");
    expect(cb.error).toBe("User cancelled");
    expect(cb.code).toBeUndefined();
  });
});
