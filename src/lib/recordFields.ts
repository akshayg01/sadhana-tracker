// Which items the daily form asks for. Pure: no Supabase import, so it's testable.
// Japa rounds are always shown and so aren't listed here.
import type { DayDraft } from "./records";

export const RECORD_FIELDS = [
  "wake",
  "mangalArati",
  "japaFinish",
  "guruPuja",
  "reading",
  "hearing",
  "services",
  "studies",
  "sleep",
  "reflection",
] as const;

export type RecordField = (typeof RECORD_FIELDS)[number];
/** Stored choices: only the differences. A missing key means "inherit". */
export type FieldOverrides = Partial<Record<RecordField, boolean>>;
export type FieldVisibility = Record<RecordField, boolean>;

/** App defaults. Studies is only for students, so a group or devotee turns it on. */
export const DEFAULT_FIELDS: FieldVisibility = {
  wake: true,
  mangalArati: true,
  japaFinish: true,
  guruPuja: true,
  reading: true,
  hearing: true,
  services: true,
  studies: false,
  sleep: true,
  reflection: true,
};

export const FIELD_LABEL_KEYS: Record<RecordField, string> = {
  wake: "record.wakeTime",
  mangalArati: "record.mangalArati",
  japaFinish: "record.japaFinish",
  guruPuja: "record.guruPuja",
  reading: "record.reading",
  hearing: "record.hearing",
  services: "record.services",
  studies: "record.studies",
  sleep: "record.sleepTime",
  reflection: "record.reflection",
};

/** Apply layers in order; a later layer wins wherever it has a choice. */
export function resolveFields(...layers: (FieldOverrides | null | undefined)[]): FieldVisibility {
  const out = { ...DEFAULT_FIELDS };
  for (const layer of layers) {
    for (const f of RECORD_FIELDS) {
      const v = layer?.[f];
      if (typeof v === "boolean") out[f] = v;
    }
  }
  return out;
}

/** Set one choice. Going back to the inherited value drops the override, so the
 *  field follows the group again. */
export function setOverride(
  overrides: FieldOverrides,
  inherited: FieldVisibility,
  field: RecordField,
  value: boolean
): FieldOverrides {
  const next = { ...overrides };
  if (value === inherited[field]) delete next[field];
  else next[field] = value;
  return next;
}

/** Fields to show for a day: a hidden field still appears if that day already has
 *  data in it, so saved entries are never invisible. */
export function visibleForDay(settings: FieldVisibility, saved: DayDraft | null): FieldVisibility {
  if (!saved) return settings;
  return {
    wake: settings.wake || !!saved.wakeTime,
    mangalArati: settings.mangalArati || !!saved.mangalArati,
    guruPuja: settings.guruPuja || !!saved.guruPuja,
    japaFinish: settings.japaFinish || !!saved.japaFinishTime,
    reading: settings.reading || saved.reading.length > 0,
    hearing: settings.hearing || saved.hearing.length > 0,
    services: settings.services || !!saved.services,
    studies: settings.studies || !!saved.studies,
    sleep: settings.sleep || !!saved.sleepTime,
    reflection: settings.reflection || !!saved.reflection,
  };
}
