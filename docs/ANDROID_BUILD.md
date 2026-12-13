# Android app (Capacitor) — build & release

The Android app is now a **Capacitor** shell around the same React/Vite app,
replacing the PWABuilder TWA. Package id stays `com.aalprep.sadhana`, so the Play
listing and upload key carry over. Background: `docs/NATIVE_ALARM_PLAN.md`.

## What the native app adds

- **Real reminders** (`src/lib/nativeReminders.ts`): the morning / 9 PM / 10 PM
  reminders are scheduled with Android itself and ring with the chosen tone
  (Srila Prabhupada's voice by default) even when the app is closed or the phone
  is locked. One notification channel per tone (Android ties sound to a channel).
  Tapping a reminder opens the Record screen.
- **Google sign-in that works in an app** (`src/lib/native.ts`): Google blocks
  sign-in inside an embedded WebView, so the app opens the system browser and
  comes back through the deep link `com.aalprep.sadhana://auth-callback` (PKCE).
- **Back button** walks back through screens, then leaves the app.
- The website/PWA behaves exactly as before; all native code is a no-op there.
  The service worker is registered on the website only.

## One-time setup

1. `npm install`
2. **Supabase** → Authentication → URL Configuration → Redirect URLs: add
   `com.aalprep.sadhana://auth-callback`
3. `npm run build && npm run android:add`
   (creates `android/`, then `scripts/android-patch.mjs` copies the tones into
   `res/raw`, adds notification/exact-alarm permissions and the sign-in deep link).
4. Commit the generated `android/` folder.
5. In `android/app/build.gradle` set `versionCode` **higher than the TWA's last
   Play release**, and a new `versionName`.
6. Optional: a monochrome notification icon `ic_stat_sadhana` in
   `res/drawable`, then add `smallIcon: "ic_stat_sadhana"` under
   `LocalNotifications` in `capacitor.config.ts` (without it Android uses the
   app icon, which can show as a plain white circle).

## Every change

```bash
npm run android:sync   # build web app, copy into android/, re-apply the patch
npm run android:open   # open in Android Studio → run on a phone
```

## Test on a phone before release

- Sign in with Google → should return to the app signed in.
- Profile → Reminders → Turn on notifications → allow; if shown, tap
  "Allow exact alarms".
- Set a reminder 2 minutes ahead, close the app, lock the phone → it should ring
  with the chosen tone. Change the tone and repeat.
- Reboot the phone → reminders should still fire.

## Release

Build a signed bundle in Android Studio with the **existing upload key** (its
SHA-256 is in `public/.well-known/assetlinks.json`) and upload it to the same
Play listing. Play Console will ask for the exact-alarm declaration: the app is
an alarm/reminder use case.

## Not in this step

A full alarm-clock mode (rings through silent mode, full-screen over the lock
screen until dismissed) needs a small custom plugin — step 4 of
`NATIVE_ALARM_PLAN.md`. iOS is not set up.
