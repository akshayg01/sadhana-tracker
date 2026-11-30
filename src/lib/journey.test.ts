import { describe, expect, it } from "vitest";
import { nextStatus, statusOf, type ProgressMap } from "./journey";

describe("nextStatus", () => {
  it("cycles pending → reading → read → pending", () => {
    expect(nextStatus("pending")).toBe("reading");
    expect(nextStatus("reading")).toBe("read");
    expect(nextStatus("read")).toBe("pending");
  });
});

describe("statusOf", () => {
  const map: ProgressMap = { "bhagavad-gita": "read", "sb-01": "reading" };
  it("returns the stored status", () => {
    expect(statusOf(map, "bhagavad-gita")).toBe("read");
    expect(statusOf(map, "sb-01")).toBe("reading");
  });
  it("treats an absent book as pending", () => {
    expect(statusOf(map, "cc-antya")).toBe("pending");
  });
});
