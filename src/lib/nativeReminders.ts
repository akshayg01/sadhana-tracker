// Android reminders via local notifications. Unlike the in-app timers, these are
// handed to the OS, so they fire when the app is closed or the phone is locked,
// and survive a reboot. Only call these when `isNative` is true.

import { LocalNotifications } from "@capacitor/local-notifications";
import { parseTime, rawSoundName, reminderItems, type ReminderSettings } from "./reminders";

// Android fixes a channel's sound when the channel is created, so each sound gets
// its own channel and the stale ones are removed.
const CHANNEL_PREFIX = "reminders_";

export async function nativePermission(): Promise<NotificationPermission> {
  const { display } = await LocalNotifications.checkPermissions();
  if (display === "granted" || display === "denied") return display;
  return "default";
}

export async function requestNativePermission(): Promise<NotificationPermission> {
  const { display } = await LocalNotifications.requestPermissions();
  return display === "granted" ? "granted" : "denied";
}

/** Make the OS schedule match the settings: drop everything pending, then
 *  schedule each enabled reminder to repeat daily at its time. */
export async function syncNativeReminders(settings: ReminderSettings): Promise<void> {
  const { notifications: pending } = await LocalNotifications.getPending();
  if (pending.length) {
    await LocalNotifications.cancel({ notifications: pending.map((n) => ({ id: n.id })) });
  }

  const items = reminderItems(settings);
  if (!items.length) return;
  if ((await nativePermission()) !== "granted") return;

  const sound = rawSoundName(settings.sound);
  const channelId = CHANNEL_PREFIX + sound;
  await LocalNotifications.createChannel({
    id: channelId,
    name: "Sadhana reminders",
    description: "Daily reminders to do and record your sadhana",
    importance: 4,
    visibility: 1,
    sound: `${sound}.mp3`,
    vibration: true,
  });
  const { channels } = await LocalNotifications.listChannels();
  for (const c of channels) {
    if (c.id.startsWith(CHANNEL_PREFIX) && c.id !== channelId) {
      await LocalNotifications.deleteChannel({ id: c.id });
    }
  }

  const notifications = items.flatMap((item) => {
    const on = parseTime(item.time);
    if (!on) return [];
    return [
      {
        id: item.id,
        channelId,
        title: item.title,
        body: item.body,
        schedule: { on, allowWhileIdle: true },
      },
    ];
  });
  if (notifications.length) await LocalNotifications.schedule({ notifications });
}
