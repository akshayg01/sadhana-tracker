import { useEffect } from "react";
import { loadDayStatus, reminderBodies } from "../lib/dayStatus";
import { getLang } from "../lib/i18n";
import { bodyFor, enabledReminders, loadSettings, playSound, type ReminderKey } from "../lib/reminders";
import { isNative } from "../lib/platform";
import {
  checkNativePermission,
  listenForReminderTaps,
  requestNativePermission,
  syncNativeReminders,
} from "../lib/nativeReminders";

/** Best-effort, in-app reminder scheduler. While the app is running (foreground
 *  or kept alive by the OS), fires a notification + plays the chosen sound at each
 *  enabled time. This is NOT a reliable alarm when the app is fully closed — that
 *  needs the native phase (docs/NATIVE_ALARM_PLAN.md). Re-reads settings whenever
 *  `reminders-changed` is dispatched (see saveSettings).
 *
 *  In the Android app the OS schedules the reminders instead (true alarms with
 *  the chosen tone, even when closed) — see src/lib/nativeReminders.ts. */
export function useReminders(active: boolean) {
  useEffect(() => {
    if (!active) return;

    if (isNative) {
      const sync = () => {
        syncNativeReminders().catch((e) => console.warn("Reminder scheduling failed", e));
      };
      listenForReminderTaps();
      // Reminders are on by default: ask for notification permission the first
      // time the app runs (Android only prompts once), then schedule the default
      // evening reminders. If already granted/denied this just re-syncs.
      void (async () => {
        if ((await checkNativePermission()) === "prompt") {
          await requestNativePermission();
        }
        sync();
      })();
      window.addEventListener("reminders-changed", sync);
      window.addEventListener("lang-changed", sync); // the text is fixed when scheduled
      return () => {
        window.removeEventListener("reminders-changed", sync);
        window.removeEventListener("lang-changed", sync);
      };
    }

    let timers: ReturnType<typeof setTimeout>[] = [];

    async function notify(key: ReminderKey, title: string) {
      const body = bodyFor(key, reminderBodies(loadDayStatus(), getLang()), true);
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
      for (const r of enabledReminders(loadSettings())) {
        const fire = () => {
          void notify(r.key, r.label);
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
  }, [active]);
}
