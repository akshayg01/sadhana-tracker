// Real reminders for the Android app: daily local notifications scheduled with the
// OS (AlarmManager under the hood), so they ring with the chosen tone — Srila
// Prabhupada's voice by default — even when the app is closed or the phone locked.
// Reads the same on-device settings as the web scheduler (src/lib/reminders.ts).
import { LocalNotifications } from "@capacitor/local-notifications";
import {
  channelIdFor,
  loadSettings,
  NATIVE_IDS,
  nativeReminders,
  rawSoundName,
  SOUNDS,
} from "./reminders";

export type NativePermission = "granted" | "denied" | "prompt";

function normalize(state: string): NativePermission {
  if (state === "granted") return "granted";
  if (state === "denied") return "denied";
  return "prompt";
}

export async function checkNativePermission(): Promise<NativePermission> {
  return normalize((await LocalNotifications.checkPermissions()).display);
}

export async function requestNativePermission(): Promise<NativePermission> {
  return normalize((await LocalNotifications.requestPermissions()).display);
}

/** Android 12+: exact timing needs "Alarms & reminders" access. */
export async function checkExactAlarms(): Promise<boolean> {
  try {
    return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === "granted";
  } catch {
    return true; // older Android: always exact
  }
}

export async function openExactAlarmSettings(): Promise<boolean> {
  try {
    return (await LocalNotifications.changeExactNotificationSetting()).exact_alarm === "granted";
  } catch {
    return true;
  }
}

let channelsReady = false;

async function ensureChannels() {
  if (channelsReady) return;
  for (const s of SOUNDS) {
    await LocalNotifications.createChannel({
      id: channelIdFor(s.id),
      name: `Sadhana reminder — ${s.label}`,
      description: "Daily sadhana reminders",
      importance: 5,
      visibility: 1,
      sound: rawSoundName(s.id),
      vibration: true,
    });
  }
  channelsReady = true;
}

/** Cancel and re-schedule all reminders from the saved settings. */
export async function syncNativeReminders(): Promise<void> {
  if ((await checkNativePermission()) !== "granted") return;
  await ensureChannels();

  await LocalNotifications.cancel({
    notifications: Object.values(NATIVE_IDS).map((id) => ({ id })),
  });

  const settings = loadSettings();
  const list = nativeReminders(settings);
  if (list.length === 0) return;

  await LocalNotifications.schedule({
    notifications: list.map((r) => ({
      id: r.id,
      title: r.title + " 🙏",
      body: "Hare Krishna — tap to record today's japa, reading and hearing.",
      channelId: channelIdFor(settings.sound),
      sound: rawSoundName(settings.sound),
      schedule: { on: { hour: r.hour, minute: r.minute }, allowWhileIdle: true },
      extra: { route: "record" },
    })),
  });
}

let tapListener = false;

/** Tapping a reminder opens the Record screen. */
export function listenForReminderTaps() {
  if (tapListener) return;
  tapListener = true;
  void LocalNotifications.addListener("localNotificationActionPerformed", () => {
    window.location.hash = "#/record";
  });
}
