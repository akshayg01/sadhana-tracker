import type { FieldVisibility } from "./recordFields";
import type { DayDraft } from "./records";
import type { Attendance } from "./types";

/** Normalise a phone number for wa.me: digits only, with country code.
 *  A bare 10-digit number is treated as Indian (+91). Returns "" if unusable. */
export function normalizeWhatsapp(raw: string | null | undefined): string {
  if (!raw) return "";
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.length === 10) digits = "91" + digits;
  return digits.length >= 11 && digits.length <= 15 ? digits : "";
}

/** "Sun, 29 Nov 2026" from a local YYYY-MM-DD key. */
export function longDate(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const ATTENDANCE_TEXT: Record<Attendance, string> = {
  meditation: "Yes (with deep meditation)",
  yes: "Yes",
  no: "No",
};

/** Plain-text sadhana report, formatted for WhatsApp (*bold*). Reading/hearing
 *  are reported even at 0 min, unless `shown` says the form doesn't ask for them. */
export function buildSadhanaMessage(
  name: string,
  date: string,
  draft: DayDraft,
  shown?: FieldVisibility
): string {
  const reading = draft.reading.filter((r) => r.book_title.trim() && r.minutes > 0);
  const hearing = draft.hearing.filter((h) => h.lecture_title.trim() && h.minutes > 0);
  const readMin = reading.reduce((s, r) => s + r.minutes, 0);
  const hearMin = hearing.reduce((s, h) => s + h.minutes, 0);

  const lines = [
    "Hare Krishna 🙏",
    `*Sadhana report — ${name}*`,
    `📅 ${longDate(date)}`,
    "",
  ];
  const wake = draft.wakeTime.trim();
  if (wake) lines.push(`🌅 Wake up: *${wake}*`);
  if (draft.mangalArati) lines.push(`🪔 Mangal Arati: *${ATTENDANCE_TEXT[draft.mangalArati]}*`);
  lines.push(`🪷 Japa: *${draft.rounds} rounds*`);
  const japaFinish = draft.japaFinishTime.trim();
  if (japaFinish) lines.push(`⏰ 16 rounds finished: *${japaFinish}*`);
  if (draft.guruPuja) lines.push(`🌸 Guru Puja: *${ATTENDANCE_TEXT[draft.guruPuja]}*`);
  if (shown?.reading !== false) {
    lines.push(
      `📖 Reading: *${readMin} min*`,
      ...reading.map((r) => `   • ${r.book_title.trim()} — ${r.minutes} min`)
    );
  }
  if (shown?.hearing !== false) {
    lines.push(
      `🎧 Hearing: *${hearMin} min*`,
      ...hearing.map((h) => `   • ${h.lecture_title.trim()} — ${h.minutes} min`)
    );
  }
  const services = draft.services.trim();
  if (services) lines.push(`🙌 Services: ${services}`);
  const studies = draft.studies.trim();
  if (studies) lines.push(`📚 Studies: ${studies}`);
  const sleep = draft.sleepTime.trim();
  if (sleep) lines.push(`🌙 Sleep: *${sleep}*`);
  const reflection = draft.reflection.trim();
  if (reflection) lines.push("", `💭 ${reflection}`);
  return lines.join("\n");
}

/** Weekly sadhana summary, formatted for WhatsApp. */
export function buildWeeklyMessage(
  name: string,
  weekStart: string,
  weekEnd: string,
  summary: { daysMet: number; rounds: number; readingMinutes: number; hearingMinutes: number },
  targetRounds: number
): string {
  return [
    "Hare Krishna 🙏",
    `*Weekly sadhana — ${name}*`,
    `📅 ${longDate(weekStart)} – ${longDate(weekEnd)}`,
    "",
    `🎯 Days target met: *${summary.daysMet}/7* (${targetRounds} rounds/day)`,
    `🪷 Total japa: *${summary.rounds} rounds*`,
    `📖 Reading: *${summary.readingMinutes} min*`,
    `🎧 Hearing: *${summary.hearingMinutes} min*`,
  ].join("\n");
}

/** wa.me link. Without a number WhatsApp opens its contact picker. */
export function whatsappUrl(phone: string, text: string): string {
  const n = normalizeWhatsapp(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
