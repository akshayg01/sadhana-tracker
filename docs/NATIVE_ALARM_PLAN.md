# Native alarm phase — Srila Prabhupada's voice reminders

> **Status (Dec 2026):** steps 1–3 are implemented — Capacitor shell, tones in
> `res/raw`, daily local notifications per tone. Build/release steps are in
> `docs/ANDROID_BUILD.md`. Step 4 (full alarm-clock mode) is still to do.

Goal: a reminder at 9 PM and 10 PM (and an optional morning wake-up) that **rings
on its own with Srila Prabhupada's voice even when the phone is locked and the app
is closed** — a real alarm, not just a notification.

## Why the web/PWA app can't do this

The app today is a **TWA** (Trusted Web Activity, package `com.aalprep.sadhana`) —
a thin Android shell that displays the website. A website has hard limits:

- It **cannot** schedule a notification for a fixed future time while fully closed.
  (`Notification Triggers`/`showTrigger` was experimental and removed from Chrome;
  `Periodic Background Sync` is throttled and not time-exact.) The only reliable
  "while closed" path is **server Web Push**, which we'd have to send on a cron.
- Even with Web Push, **Android picks the notification sound** — you cannot play
  Prabhupada's voice from the notification itself. Custom audio only plays after
  the user taps the notification and the app opens.

So the in-app scheduler (`src/hooks/useReminders.ts`) is best-effort only: it works
while the app runs. A true alarm needs native code.

## Recommended approach: migrate the shell to Capacitor

Replace the PWABuilder TWA with a **Capacitor** Android project. This keeps the
entire existing React/Vite web app as-is (loaded into a WebView) while giving us
native APIs.

1. **Add Capacitor** to this repo:
   ```bash
   npm i @capacitor/core @capacitor/android @capacitor/local-notifications
   npx cap init "Sadhana Tracker" com.aalprep.sadhana --web-dir dist
   npx cap add android
   ```
   Keep `com.aalprep.sadhana` as the package so the existing Play listing and the
   `assetlinks.json` upload-key fingerprints keep working.

2. **Bundle the audio** at `android/app/src/main/res/raw/prabhupada_wakeup.mp3`
   (res/raw names must be lowercase, letters/digits/underscore).

3. **Schedule daily local notifications with the custom sound** via
   `@capacitor/local-notifications`. A custom `sound` + a dedicated notification
   **channel** (Android 8+ ties sound to the channel) gives Prabhupada's voice:
   ```ts
   import { LocalNotifications } from "@capacitor/local-notifications";
   await LocalNotifications.createChannel({
     id: "sadhana-alarm", name: "Sadhana reminders",
     importance: 5, sound: "prabhupada_wakeup.mp3", visibility: 1,
   });
   await LocalNotifications.schedule({ notifications: [
     { id: 1, channelId: "sadhana-alarm", title: "Fill your sadhana card 🙏",
       body: "Hare Krishna — record today's japa, reading and hearing.",
       schedule: { on: { hour: 21, minute: 0 }, allowWhileIdle: true } },
     { id: 2, channelId: "sadhana-alarm", /* …22:00… */ },
   ]});
   ```
   Read the user's times from the same on-device `reminder_settings` the web app
   already writes, and re-schedule whenever they change.

4. **For a full alarm-clock experience** (rings through silent mode, full-screen
   over the lock screen, keeps ringing until dismissed) the notification channel is
   not enough — add a small native plugin using `AlarmManager.setAlarmClock()` +
   an `Activity` with `USE_FULL_SCREEN_INTENT` and a looping `MediaPlayer`. Request
   `SCHEDULE_EXACT_ALARM` (Android 12+) and `POST_NOTIFICATIONS` (Android 13+).

5. **Build & release**: `npm run build && npx cap sync android`, open in Android
   Studio, sign with the **existing upload key** (its SHA-256 is already in
   `public/.well-known/assetlinks.json`), and push a new release to Play.

## What's already in place (web groundwork, this phase)

- Reminder settings UI + on-device store: `src/lib/reminders.ts`,
  `src/components/ReminderSettings.tsx` (times, enable toggles, voice/chime choice).
- Best-effort in-app scheduler: `src/hooks/useReminders.ts`.
- Audio slot + instructions: `public/audio/`.

The native phase reads the same `reminder_settings` and the same audio clip, so
moving to Capacitor is additive — no rework of the web app.
