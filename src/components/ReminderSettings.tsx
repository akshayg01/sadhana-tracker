import { useEffect, useState } from "react";
import { AlarmClock, Bell, BellRing, Play } from "lucide-react";
import { isNative } from "../lib/platform";
import {
  checkExactAlarms,
  checkNativePermission,
  openExactAlarmSettings,
  requestNativePermission,
  sendTestNotification,
  syncNativeReminders,
} from "../lib/nativeReminders";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  playSound,
  requestNotificationPermission,
  saveSettings,
  SOUNDS,
  type Reminder,
  type ReminderSettings as Settings,
} from "../lib/reminders";
import { useLang } from "../hooks/useLang";

const ROWS: { key: "morning" | "eveningFirst" | "eveningSecond"; labelKey: string; hintKey: string }[] = [
  { key: "morning", labelKey: "reminders.morning", hintKey: "reminders.morningHint" },
  { key: "eveningFirst", labelKey: "reminders.evening", hintKey: "reminders.eveningHint" },
  { key: "eveningSecond", labelKey: "reminders.final", hintKey: "reminders.finalHint" },
];

export default function ReminderSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [perm, setPerm] = useState<NotificationPermission>(
    isNative ? "default" : typeof Notification !== "undefined" ? Notification.permission : "denied"
  );
  const [exact, setExact] = useState(true);
  const [testMsg, setTestMsg] = useState<string | null>(null);
  const { t } = useLang();

  useEffect(() => {
    setSettings(loadSettings());
    if (isNative) {
      void checkNativePermission().then((p) => setPerm(p === "prompt" ? "default" : p));
      void checkExactAlarms().then(setExact);
    }
  }, []);

  function update(next: Settings) {
    setSettings(next);
    saveSettings(next);
  }

  function patchRow(key: typeof ROWS[number]["key"], patch: Partial<Reminder>) {
    update({ ...settings, [key]: { ...settings[key], ...patch } });
  }

  async function enableNotifications() {
    if (isNative) {
      const p = await requestNativePermission();
      setPerm(p === "prompt" ? "default" : p);
      if (p === "granted") {
        setExact(await checkExactAlarms());
        await syncNativeReminders();
      }
      return;
    }
    setPerm(await requestNotificationPermission());
  }

  async function allowExactAlarms() {
    setExact(await openExactAlarmSettings());
    await syncNativeReminders();
  }

  async function testNotification() {
    const err = await sendTestNotification();
    setTestMsg(err ?? t("reminders.testSent"));
    setTimeout(() => setTestMsg(null), 4000);
  }

  return (
    <div className="card">
      <div className="mb-1 flex items-center gap-2 font-semibold text-stone-800">
        <Bell size={18} className="text-saffron-600" /> {t("reminders.title")}
      </div>
      <p className="mb-3 text-sm text-stone-500">{t("reminders.desc")}</p>

      {/* Permission */}
      {perm !== "granted" && (
        <button className="btn-primary mb-3 w-full" onClick={enableNotifications} disabled={perm === "denied"}>
          <BellRing size={16} />
          {perm === "denied"
            ? isNative
              ? t("reminders.blockedNative")
              : t("reminders.blockedWeb")
            : t("reminders.turnOn")}
        </button>
      )}

      {isNative && perm === "granted" && !exact && (
        <button className="btn-ghost mb-3 w-full" onClick={allowExactAlarms}>
          <AlarmClock size={16} />
          {t("reminders.allowExact")}
        </button>
      )}

      {isNative && perm === "granted" && (
        <>
          <button className="btn-ghost mb-1 w-full" onClick={testNotification}>
            <BellRing size={16} /> {t("reminders.test")}
          </button>
          {testMsg && <p className="mb-2 text-center text-xs text-stone-500">{testMsg}</p>}
        </>
      )}

      {/* Reminder rows */}
      <div className="space-y-2">
        {ROWS.map(({ key, labelKey, hintKey }) => {
          const r = settings[key];
          return (
            <div
              key={key}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                r.enabled ? "border-saffron-200 bg-saffron-50/50" : "border-stone-200"
              }`}
            >
              <Toggle checked={r.enabled} onChange={(v) => patchRow(key, { enabled: v })} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-stone-800">{t(labelKey)}</div>
                <div className="truncate text-xs text-stone-400">{t(hintKey)}</div>
              </div>
              <input
                type="time"
                className="field w-28 !py-1.5 text-center"
                value={r.time}
                onChange={(e) => patchRow(key, { time: e.target.value })}
              />
            </div>
          );
        })}
      </div>

      {/* Sound choice + preview */}
      <div className="mt-3 flex items-center gap-2">
        <select
          className="field flex-1"
          value={settings.sound}
          onChange={(e) => update({ ...settings, sound: e.target.value })}
        >
          {SOUNDS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <button className="btn-ghost !px-4" onClick={() => playSound(settings.sound)} aria-label={t("reminders.previewSound")}>
          <Play size={18} />
        </button>
      </div>

      <p className="mt-3 text-xs leading-relaxed text-stone-400">
        {isNative ? t("reminders.noteNative") : t("reminders.noteWeb")}
      </p>
    </div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-saffron-500" : "bg-stone-300"
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[1.375rem]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}
