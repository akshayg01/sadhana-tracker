import { useEffect } from "react";
import { loadSettings, playSound, reminderItems } from "../lib/reminders";
import { nativePermission, requestNativePermission, syncNativeReminders } from "../lib/nativeReminders";
import { isNative } from "../lib/platform";

/** Keeps reminders scheduled while a devotee is signed in. Re-reads settings
 *  whenever `reminders-changed` is dispatched (see saveSettings).
 *
 *  • Android app: hands the schedule to the OS, so reminders fire with the chosen
 *    sound even when the app is closed or the phone is locked.
 *  • Web / PWA: best-effort timers that only fire while the app is running. */
export function useReminders(active: boolean) {
  useEffect(() => {
    if (!active) return;
    return isNative ? scheduleNative() : scheduleInApp();
  }, [active]);
}

function scheduleNative(): () => void {
  const sync = () => {
    syncNativeReminders(loadSettings()).catch((e) => console.error("Reminder sync failed:", e));
  };

  // Ask for notification permission once, on first run, so the default evening
  // reminders work without a trip to the profile page.
  void (async () => {
    try {
      if ((await nativePermission()) === "default") await requestNativePermission();
    } catch (e) {
      console.error("Notification permission check failed:", e);
    }
    sync();
  })();

  window.addEventListener("reminders-changed", sync);
  return () => window.removeEventListener("reminders-changed", sync);
}

function scheduleInApp(): () => void {
  let timers: ReturnType<typeof setTimeout>[] = [];

  async function notify(title: string, body: string) {
    playSound(loadSettings().sound);
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
          body,
          icon: "/icon-192.png",
          badge: "/favicon-32.png",
          tag: "sadhana-reminder",
        });
        return;
      }
    } catch {
      /* fall through to Notification constructor */
    }
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/icon-192.png" });
    }
  }

  function msUntil(time: string): number {
    const [h, m] = time.split(":").map(Number);
    const now = new Date();
    const t = new Date(now);
    t.setHours(h, m, 0, 0);
    if (t.getTime() <= now.getTime()) t.setDate(t.getDate() + 1);
    return t.getTime() - now.getTime();
  }

  function schedule() {
    timers.forEach(clearTimeout);
    timers = [];
    for (const r of reminderItems(loadSettings())) {
      const fire = () => {
        void notify(r.title, r.body);
        // Re-arm for the next day.
        timers.push(setTimeout(fire, 24 * 60 * 60 * 1000));
      };
      timers.push(setTimeout(fire, msUntil(r.time)));
    }
  }

  schedule();
  window.addEventListener("reminders-changed", schedule);
  return () => {
    timers.forEach(clearTimeout);
    window.removeEventListener("reminders-changed", schedule);
  };
}
