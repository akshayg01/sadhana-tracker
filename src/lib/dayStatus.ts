// Today's target and progress, kept on-device so reminders can say what's pending
// even while the app is closed. Written after loading and after each save.
import { localDateKey } from "./date";
import { translate, type Lang } from "./i18n";
import type { FieldVisibility } from "./recordFields";
import type { TargetValues } from "./stats";

export interface DayStatus {
  date: string; // the day `done` belongs to
  target: TargetValues;
  done: TargetValues | null; // null = nothing recorded that day
}

const KEY = "day_status";

export function loadDayStatus(): DayStatus | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as DayStatus | null;
  } catch {
    return null;
  }
}

/** Store the status and, if it changed, have the reminders rescheduled. */
export function saveDayStatus(s: DayStatus): void {
  const next = JSON.stringify(s);
  try {
    if (localStorage.getItem(KEY) === next) return;
    localStorage.setItem(KEY, next);
  } catch {
    return;
  }
  window.dispatchEvent(new Event("reminders-changed"));
}

/** A target only counts for items the devotee's form asks for. */
export function targetForForm(target: TargetValues, fields: FieldVisibility): TargetValues {
  return {
    japa_rounds: target.japa_rounds,
    reading_minutes: fields.reading ? target.reading_minutes : 0,
    hearing_minutes: fields.hearing ? target.hearing_minutes : 0,
  };
}

/** What's still to do; never negative. */
export function remaining(target: TargetValues, done: TargetValues | null): TargetValues {
  const left = (k: keyof TargetValues) => Math.max(0, target[k] - (done?.[k] ?? 0));
  return {
    japa_rounds: left("japa_rounds"),
    reading_minutes: left("reading_minutes"),
    hearing_minutes: left("hearing_minutes"),
  };
}

function describe(v: TargetValues, lang: Lang): string {
  const parts: string[] = [];
  if (v.japa_rounds) parts.push(translate("target.roundsPart", lang, { n: v.japa_rounds }));
  if (v.reading_minutes) parts.push(translate("target.readingPart", lang, { n: v.reading_minutes }));
  if (v.hearing_minutes) parts.push(translate("target.hearingPart", lang, { n: v.hearing_minutes }));
  return parts.join(" · ");
}

export interface ReminderBodies {
  /** The full target: for the morning reminder. */
  target: string;
  /** A day with nothing recorded: everything is pending. */
  nothingDone: string;
  /** Today, if something is recorded; null = same as nothingDone. */
  today: string | null;
}

export function reminderBodies(status: DayStatus | null, lang: Lang, today = localDateKey()): ReminderBodies {
  const full = status ? describe(status.target, lang) : "";
  if (!status || !full) {
    const generic = translate("reminders.bodyGeneric", lang);
    return { target: generic, nothingDone: generic, today: null };
  }
  const done = status.date === today ? status.done : null;
  const left = describe(remaining(status.target, done), lang);
  return {
    target: translate("reminders.bodyTarget", lang, { list: full }),
    nothingDone: translate("reminders.bodyPending", lang, { list: full }),
    today: !done
      ? null
      : left
        ? translate("reminders.bodyPending", lang, { list: left })
        : translate("reminders.bodyDone", lang),
  };
}
