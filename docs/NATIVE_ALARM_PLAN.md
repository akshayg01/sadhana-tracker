# Native Android app — reminders

The Android app is a **Capacitor** shell (`android/`, package `com.aalprep.sadhana`)
around the same React/Vite web app. It replaces the earlier PWABuilder TWA, which
could not fire a reminder while closed or choose the notification sound.

## What works now

- **Daily reminders through the OS.** `src/lib/nativeReminders.ts` schedules one
  repeating local notification per enabled reminder
  (`@capacitor/local-notifications`). They fire when the app is closed or the
  phone is locked, and are restored after a reboot.
- **Chosen sound.** The clip picked in Profile → Reminders plays as the
  notification sound. Android fixes a channel's sound at creation, so there is one
  channel per sound (`reminders_<sound>`); stale ones are deleted.
- **Same settings as the web.** Both schedulers read `reminder_settings`
  (localStorage) through `reminderItems()` in `src/lib/reminders.ts`.
  `src/hooks/useReminders.ts` picks the native or in-app scheduler.
- **Google sign-in.** Google blocks OAuth in a WebView, so the app opens it in a
  browser tab and returns through the deep link `com.aalprep.sadhana://auth-callback`
  (`src/lib/nativeApp.ts`, intent-filter in `AndroidManifest.xml`).

## Adding a new reminder (e.g. a habit)

Add a `ReminderItem` to the list returned by `reminderItems()` — a stable integer
`id` (100+ for habits; 1–99 are sadhana reminders), `title`, `body`, `time`. Both
schedulers pick it up; nothing in the native layer changes.

## Build

```bash
npm run build:android   # tsc + vite build (no service worker) + copy audio + cap sync
npm run android         # the above, then open Android Studio
```

Needs `.env.local` with the Supabase keys, JDK 21 and the Android SDK (Android
Studio). Without a local toolchain, the **Android debug APK** GitHub workflow
builds an installable APK (needs the two `VITE_SUPABASE_*` repository secrets).

Reminder clips are copied from `public/audio/` into `res/raw` by
`scripts/sync-android-audio.mjs` (hyphens → underscores; git-ignored).

## One-time setup before it works end to end

1. **Supabase → Auth → URL Configuration → Redirect URLs**: add
   `com.aalprep.sadhana://auth-callback`. Without it sign-in in the app returns to
   the website instead of the app.
2. **Launcher icon / splash**: still the Capacitor defaults. Replace via Android
   Studio (*New → Image Asset*) or `@capacitor/assets` using `public/brand/logo-mark.png`.
3. **Play release**: set `versionCode` in `android/app/build.gradle` above the
   current TWA release, and sign with the existing upload key.

## Known limits

- Reminders are **inexact**: Android may deliver them a few minutes late in Doze /
  battery saver. Exact delivery needs the user to grant "Alarms & reminders"
  (`SCHEDULE_EXACT_ALARM`), which is not requested yet.
- It is a **notification, not an alarm**: it plays the clip once and respects
  silent / Do Not Disturb. A full alarm (rings through silent, full-screen over the
  lock screen, loops until dismissed) needs a small native plugin —
  `AlarmManager.setAlarmClock()` + a full-screen-intent activity + looping
  `MediaPlayer`.
- A reminder fires even if the day is already recorded.
- Settings are per device; nothing is synced to the server.
