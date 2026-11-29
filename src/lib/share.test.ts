import { describe, expect, it } from "vitest";
import { buildSadhanaMessage, normalizeWhatsapp, whatsappUrl } from "./share";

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

  it("omits reflection when empty", () => {
    expect(buildSadhanaMessage("A", "2026-11-29", { ...draft, reflection: " " })).not.toContain("💭");
  });
});

describe("whatsappUrl", () => {
  it("encodes text and works without a number", () => {
    expect(whatsappUrl("", "a b")).toBe("https://wa.me/?text=a%20b");
    expect(whatsappUrl("9876543210", "x")).toBe("https://wa.me/919876543210?text=x");
  });
});
