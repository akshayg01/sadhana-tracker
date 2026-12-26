import { describe, expect, it } from "vitest";
import { dicts, LANGS, translate } from "./i18n";

const slots = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("translations", () => {
  for (const { id } of LANGS) {
    it(`${id} has every English key, with the same slots`, () => {
      expect(Object.keys(dicts[id]).sort()).toEqual(Object.keys(dicts.en).sort());
      for (const key of Object.keys(dicts.en)) {
        expect(slots(dicts[id][key]), key).toEqual(slots(dicts.en[key]));
      }
    });
  }

  it("fills slots in Hindi", () => {
    expect(translate("record.minUnit", "hi", { n: 20 })).toBe("20 मिनट");
  });
});
