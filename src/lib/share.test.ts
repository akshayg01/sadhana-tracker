import { describe, expect, it } from "vitest";
import { resolveFields } from "./recordFields";
import { buildSadhanaMessage, buildWeeklyMessage, normalizeWhatsapp, whatsappUrl } from "./share";

describe("normalizeWhatsapp", () => {
  it("adds +91 to bare 10-digit numbers", () => {
    expect(normalizeWhatsapp("98765 43210")).toBe("919876543210");
  });
  it("strips leading 0 / 00 and punctuation", () => {
    expect(normalizeWhatsapp("09876543210")).toBe("919876543210");
    expect(normalizeWhatsapp("+91-98765-43210")).toBe("919876543210");
    expect(normalizeWhatsapp("0044 7700 900123")).toBe("447700900123");
  });
  it("rejects junk", () => {
    expect(normalizeWhatsapp("12345")).toBe("");
    expect(normalizeWhatsapp(null)).toBe("");
  });
});

describe("buildSadhanaMessage", () => {
  const draft = {
    rounds: 16,
    wakeTime: "",
    mangalArati: "" as const,
    japaFinishTime: "",
    guruPuja: "" as const,
    services: "",
    studies: "",
    sleepTime: "",
    reflection: "  Felt peaceful  ",
    reading: [
      { book_title: "Bhagavad-gita", minutes: 20 },
      { book_title: "", minutes: 10 }, // dropped: no title
    ],
    hearing: [{ lecture_title: "SB 1.2.6", minutes: 30 }],
  };
  const msg = buildSadhanaMessage("Akshay", "2026-11-29", draft);

  it("includes totals and only valid sessions", () => {
    expect(msg).toContain("Japa: *16 rounds*");
    expect(msg).toContain("Reading: *20 min*");
    expect(msg).toContain("• Bhagavad-gita — 20 min");
    expect(msg).toContain("Hearing: *30 min*");
    expect(msg).toContain("💭 Felt peaceful");
    expect(msg).toMatch(/29 Nov,? 2026/);
  });

  it("includes the japa finish time only when set", () => {
    expect(msg).not.toContain("16 rounds finished");
    const done = { ...draft, japaFinishTime: "07:30" };
    expect(buildSadhanaMessage("A", "2026-11-29", done)).toContain("16 rounds finished: *07:30*");
  });

  it("includes Mangal Arati and Guru Puja in order, only when answered", () => {
    expect(msg).not.toContain("Arati");
    const out = buildSadhanaMessage("A", "2026-11-29", { ...draft, mangalArati: "meditation", guruPuja: "no" });
    expect(out).toMatch(/Mangal Arati: \*Yes \(with deep meditation\)\*[^]*Japa:[^]*Guru Puja: \*No\*[^]*Reading:/);
  });

  it("leaves out reading when the form doesn't ask for it", () => {
    const out = buildSadhanaMessage("A", "2026-11-29", draft, resolveFields({ reading: false }));
    expect(out).not.toContain("Reading");
    expect(out).toContain("Hearing: *30 min*");
  });

  it("omits reflection when empty", () => {
    expect(buildSadhanaMessage("A", "2026-11-29", { ...draft, reflection: " " })).not.toContain("💭");
  });
});

describe("buildWeeklyMessage", () => {
  const msg = buildWeeklyMessage(
    "Akshay",
    "2026-11-23",
    "2026-11-29",
    { daysMet: 5, rounds: 96, readingMinutes: 140, hearingMinutes: 210 },
    16
  );
  it("includes the week range, days met, and totals", () => {
    expect(msg).toContain("*Weekly sadhana — Akshay*");
    expect(msg).toMatch(/23 Nov,? 2026 – .*29 Nov,? 2026/);
    expect(msg).toContain("Days target met: *5/7* (16 rounds/day)");
    expect(msg).toContain("Total japa: *96 rounds*");
    expect(msg).toContain("Reading: *140 min*");
    expect(msg).toContain("Hearing: *210 min*");
  });
});

describe("whatsappUrl", () => {
  it("encodes text and works without a number", () => {
    expect(whatsappUrl("", "a b")).toBe("https://wa.me/?text=a%20b");
    expect(whatsappUrl("9876543210", "x")).toBe("https://wa.me/919876543210?text=x");
  });
});
