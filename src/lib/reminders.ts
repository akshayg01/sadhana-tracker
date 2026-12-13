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

/** All enabled reminders, in {label, time} form. */
export function enabledReminders(s: ReminderSettings): { key: keyof ReminderSettings; label: string; time: string }[] {
  const out: { key: keyof ReminderSettings; label: string; time: string }[] = [];
  if (s.morning.enabled) out.push({ key: "morning", label: "Morning sadhana", time: s.morning.time });
  if (s.eveningFirst.enabled) out.push({ key: "eveningFirst", label: "Fill your sadhana card", time: s.eveningFirst.time });
  if (s.eveningSecond.enabled) out.push({ key: "eveningSecond", label: "Last reminder — sadhana card", time: s.eveningSecond.time });
  return out;
}

// ── Native (Capacitor Android) scheduling helpers — pure, unit-tested ───────────
// The Android app bundles every clip in res/raw (copied by scripts/android-patch.mjs),
// where names may only use lowercase letters, digits and underscores.

/** res/raw file name for a sound id, e.g. "chant-chant-chant-1" → "chant_chant_chant_1.mp3". */
export function rawSoundName(soundId: string): string {
  const id = SOUNDS.some((s) => s.id === soundId) ? soundId : DEFAULT_SOUND;
  return `${id.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.mp3`;
}

/** Android ties a sound to a notification channel and a channel can't be changed
 *  once created, so each tone gets its own channel. */
export function channelIdFor(soundId: string): string {
  return `sadhana-${rawSoundName(soundId).replace(/\.mp3$/, "")}`;
}

/** Stable notification ids per reminder slot, so re-scheduling replaces them. */
export const NATIVE_IDS = { morning: 101, eveningFirst: 102, eveningSecond: 103 } as const;

export interface NativeReminder {
  id: number;
  title: string;
  hour: number;
  minute: number;
}

/** The daily repeating reminders to schedule natively for these settings. */
export function nativeReminders(s: ReminderSettings): NativeReminder[] {
  return enabledReminders(s).map((r) => {
    const [hour, minute] = r.time.split(":").map(Number);
    return { id: NATIVE_IDS[r.key as keyof typeof NATIVE_IDS], title: r.label, hour, minute };
  });
}
