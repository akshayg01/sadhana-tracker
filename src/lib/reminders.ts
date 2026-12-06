// Reminder settings + best-effort in-app scheduling.
//
// IMPORTANT — platform reality: a web app (even installed as a PWA, even wrapped
// in the current TWA) CANNOT reliably fire a notification at a fixed time while
// closed, and CANNOT play custom audio (Srila Prabhupada's voice) from a system
// notification — Android chooses the notification sound. So:
//   • What works here: while the app is open/running, we schedule same-day
//     notifications and can play the audio clip in-page.
//   • A true alarm (rings Prabhupada's voice even when locked/closed) requires the
//     native Android phase — see docs/NATIVE_ALARM_PLAN.md.
// Settings live on-device (localStorage) because the eventual native alarm also
// reads on-device schedule, so there's nothing to sync to the server yet.

export interface Reminder {
  enabled: boolean;
  time: string; // "HH:MM" 24h, local
}

export interface ReminderSettings {
  morning: Reminder;
  eveningFirst: Reminder;
  eveningSecond: Reminder;
  sound: string; // a SOUNDS[].id
}

const KEY = "reminder_settings";

// Catalog of reminder tones. Files live in /public/audio (clean, web-safe names).
export interface Sound {
  id: string;
  label: string;
  file: string;
}
export const SOUNDS: Sound[] = [
  { id: "prabhupada-message", label: "Srila Prabhupada — a message", file: "/audio/prabhupada-message.mp3" },
  { id: "prahlad-hare-krishna", label: "Hare Krishna — Sri Prahlad", file: "/audio/prahlad-hare-krishna.mp3" },
  { id: "govinda-hare-krishna", label: "Govinda Hare Krishna", file: "/audio/govinda-hare-krishna.mp3" },
  { id: "jai-jagannath", label: "Jai Jagannath", file: "/audio/jai-jagannath.mp3" },
  { id: "chant-chant-chant-1", label: "Chant Chant Chant (1)", file: "/audio/chant-chant-chant-1.mp3" },
  { id: "chant-chant-chant-2", label: "Chant Chant Chant (2)", file: "/audio/chant-chant-chant-2.mp3" },
  { id: "nokia-hare-krishna", label: "Nokia Hare Krishna", file: "/audio/nokia-hare-krishna.mp3" },
  { id: "rat-race-1", label: "Rat Race (1)", file: "/audio/rat-race-1.mp3" },
  { id: "rat-race-2", label: "Rat Race (2)", file: "/audio/rat-race-2.mp3" },
];

export const DEFAULT_SOUND = SOUNDS[0].id;

export const DEFAULT_SETTINGS: ReminderSettings = {
  morning: { enabled: false, time: "05:00" },
  eveningFirst: { enabled: true, time: "21:00" },
  eveningSecond: { enabled: true, time: "22:00" },
  sound: DEFAULT_SOUND,
};

function soundFile(id: string): string {
  return (SOUNDS.find((s) => s.id === id) ?? SOUNDS[0]).file;
}

export function loadSettings(): ReminderSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<ReminderSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: ReminderSettings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
  window.dispatchEvent(new Event("reminders-changed"));
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!("Notification" in window)) return "denied";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

/** Play a reminder sound clip by id. Resolves even if the file is missing. */
export function playSound(soundId: string): HTMLAudioElement | null {
  try {
    const audio = new Audio(soundFile(soundId));
    audio.play().catch(() => {});
    return audio;
  } catch {
    return null;
  }
}

/** One daily reminder to deliver. Both schedulers (in-app timers on the web,
 *  native notifications on Android) work from this list, so a new kind of
 *  reminder — e.g. a habit to track — only has to add items here.
 *  `id` must be a stable integer: Android uses it to replace/cancel the alarm.
 *  1–99 are reserved for sadhana reminders; habits should start at 100. */
export interface ReminderItem {
  id: number;
  title: string;
  body: string;
  time: string; // "HH:MM" 24h, local
}

const CARD_BODY = "Record today's japa, reading and hearing. Hare Krishna 🙏";

/** All enabled reminders as deliverable items. */
export function reminderItems(s: ReminderSettings): ReminderItem[] {
  const out: ReminderItem[] = [];
  if (s.morning.enabled)
    out.push({ id: 1, title: "Morning sadhana", body: "Hare Krishna — time for your japa 🙏", time: s.morning.time });
  if (s.eveningFirst.enabled)
    out.push({ id: 2, title: "Fill your sadhana card", body: CARD_BODY, time: s.eveningFirst.time });
  if (s.eveningSecond.enabled)
    out.push({ id: 3, title: "Last reminder — sadhana card", body: CARD_BODY, time: s.eveningSecond.time });
  return out;
}

/** "HH:MM" → hour/minute, or null if malformed (e.g. a cleared time input). */
export function parseTime(time: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  return hour < 24 && minute < 60 ? { hour, minute } : null;
}

/** Android resource name of a sound's clip in res/raw (no hyphens allowed there).
 *  Must match the renaming in scripts/sync-android-audio.mjs. */
export function rawSoundName(soundId: string): string {
  const id = SOUNDS.some((s) => s.id === soundId) ? soundId : DEFAULT_SOUND;
  return id.replace(/-/g, "_");
}
