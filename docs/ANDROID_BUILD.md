# Android app (Capacitor) — build, sign & Play Store release

The Android app is a **Capacitor** shell around the same React/Vite web app,
replacing the old PWABuilder TWA. The package id stays `com.aalprep.sadhana`, so
the existing Play listing, reviews, and Play App Signing all carry over.
Background on the alarm design: `docs/NATIVE_ALARM_PLAN.md`.

> **New here?** Read [Mental model](#mental-model) first — it explains *why* each
> step exists. If you just want the commands, jump to
> [The deployment flow](#the-deployment-flow).

---

## Contents

1. [Mental model](#mental-model) — how the pieces fit, and why
2. [What the native app adds](#what-the-native-app-adds)
3. [Prerequisites (one-time)](#prerequisites-one-time)
4. [Signing & Play App Signing](#signing--play-app-signing) — the part people get wrong
5. [The deployment flow](#the-deployment-flow) — diagram + commands
6. [Step-by-step: build a release bundle](#step-by-step-build-a-release-bundle)
7. [Step-by-step: upload to Play Console](#step-by-step-upload-to-play-console)
8. [Release tracks (test before production)](#release-tracks-test-before-production)
9. [Everyday workflow](#everyday-workflow)
10. [Testing reminders on a real phone](#testing-reminders-on-a-real-phone)
11. [Troubleshooting](#troubleshooting)
12. [Glossary](#glossary)

---

## Mental model

A Play Store Android app is **one binary** (`.aab`) that the Play Console
distributes to phones. Everything below is just the pipeline that turns our
React code into that binary and gets it onto the store, correctly signed.

```mermaid
flowchart LR
    A["React / Vite<br/>source"] -->|npm run build| B["dist/<br/>(web bundle)"]
    B -->|cap sync| C["android/<br/>(native project)"]
    C -->|gradlew bundleRelease| D["app-release.aab<br/>(signed with UPLOAD key)"]
    D -->|upload| E["Play Console"]
    E -->|Google re-signs with<br/>APP SIGNING key| F["Download served<br/>to phones"]
```

Three ideas carry the whole process:

- **The web app *is* the app.** Capacitor wraps our `dist/` build in a native
  WebView. So every release starts with a normal `npm run build`; the native
  layer only adds reminders, native Google sign-in, and the back button
  (see below). Nothing about the UI changes between web and app.
- **The `android/` folder is generated, then patched.** `cap add`/`cap sync`
  scaffold it; `scripts/android-patch.mjs` then copies the reminder tones into
  `res/raw` and adds the permissions + sign-in deep link to the manifest. Never
  hand-edit things the patch owns — re-run the sync instead.
- **Two keys sign the app, not one.** This is the single most common source of
  rejected uploads — see [Signing & Play App Signing](#signing--play-app-signing).

---

## What the native app adds

Everything here is a **no-op on the website** — the PWA behaves exactly as
before, and the service worker is registered on the web only.

| Feature | File | Why it needs native |
| --- | --- | --- |
| **Real reminders** | `src/lib/nativeReminders.ts` | The morning / 9 PM / 10 PM reminders are scheduled with Android itself and ring with the chosen tone (Srila Prabhupada's voice by default) **even when the app is closed or the phone is locked**. One notification channel per tone (Android ties sound to a channel). Tapping a reminder opens the Record screen. A browser tab can't do any of this. |
| **Google sign-in that works in an app** | `src/lib/native.ts` | Google blocks OAuth inside an embedded WebView. The app opens the **system browser** and returns through the deep link `com.aalprep.sadhana://auth-callback` (PKCE). |
| **Hardware back button** | `src/lib/native.ts` | Walks back through screens, then leaves the app. |

---

## Prerequisites (one-time)

### 1. Developer toolchain

Installing **[Android Studio](https://developer.android.com/studio)** gives you
everything in one installer: the **JDK**, the **Android SDK**, and an
**emulator**. After installing, reopen your terminal so `JAVA_HOME` and the SDK
path are on `PATH`. Verify:

```bash
java -version      # should print a JDK version
adb devices        # should run (lists connected phones/emulators)
```

> On Windows, Gradle is invoked as `.\gradlew.bat …` in PowerShell, or
> `./gradlew …` in Git Bash. The rest of this doc uses the `./gradlew` form.

### 2. Supabase redirect URL (for native sign-in)

Supabase → **Authentication → URL Configuration → Redirect URLs** → add:

```
com.aalprep.sadhana://auth-callback
```

Without this, native Google sign-in returns an error instead of coming back into
the app.

### 3. Generate the native project

```bash
npm install
npm run build
npm run android:add    # cap add android + scripts/android-patch.mjs
```

`android:add` creates `android/`, copies the tones into `res/raw`, and adds the
notification/exact-alarm permissions and the sign-in deep link. Commit the
generated `android/` folder (it's part of the app now).

---

## Signing & Play App Signing

**Read this before your first release — it's where uploads get rejected.**

Play uses **Play App Signing**: there are *two* keys, with different jobs.

```mermaid
flowchart TB
    subgraph You["On your machine"]
        UK["UPLOAD key<br/>(your keystore .jks)"]
    end
    subgraph Google["Google Play"]
        AK["APP SIGNING key<br/>(Google holds this)"]
    end
    AAB["app-release.aab"] -->|you sign with| UK
    UK -->|upload| Google
    Google -->|Google strips your signature,<br/>re-signs with| AK
    AK --> Phone["APK delivered to the phone"]
```

- **Upload key** — *yours*. You sign every `.aab` with it. Play checks the
  signature to confirm the upload is really from you, then discards it.
- **App signing key** — *Google's*. Google re-signs the app with this before
  delivering it to phones. This is the identity the device trusts forever.

Both fingerprints are recorded in
`public/.well-known/assetlinks.json` (they came over from the TWA). **Do not
change that file** — it's what links the installed app to the website.

### What this means for us

Sadhana Tracker **already shipped on Play as a TWA**, so Google already holds the
app signing key, and an upload key is already registered. Therefore:

1. **Reuse the existing upload keystore.** Sign with the same `.jks` the TWA used.
   - Lost it? In Play Console → **Setup → App integrity → App signing**, use
     **"Request upload key reset"** to register a new one. (This does *not* touch
     the app signing key, so existing installs keep updating.)
2. **Never run `keytool -genkey` to make a brand-new key and expect Play to accept
   it** — Play will reject an `.aab` signed by an unregistered upload key with
   *"Your Android App Bundle is signed with the wrong key."*

### Wiring the upload key into Gradle

The freshly generated `android/app/build.gradle` has **no release signing config**
(`versionCode 1`, `versionName "1.0"`). Add signing so `bundleRelease` produces a
signed bundle.

**a.** Put the keystore somewhere outside git, and create
`android/keystore.properties` (git-ignored — see below):

```properties
storeFile=../../sadhana-upload.jks
storePassword=<your store password>
keyAlias=<your alias>
keyPassword=<your key password>
```

**b.** In `android/app/build.gradle`, load it and reference it in the release
build type:

```gradle
// top of the file, after `apply plugin`
def keystorePropsFile = rootProject.file("keystore.properties")
def keystoreProps = new Properties()
if (keystorePropsFile.exists()) {
    keystoreProps.load(new FileInputStream(keystorePropsFile))
}

android {
    // …
    signingConfigs {
        release {
            if (keystorePropsFile.exists()) {
                storeFile file(keystoreProps['storeFile'])
                storePassword keystoreProps['storePassword']
                keyAlias keystoreProps['keyAlias']
                keyPassword keystoreProps['keyPassword']
            }
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release   // <-- add this line
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
```

**c.** Keep secrets out of git. Add to the repo root `.gitignore`:

```gitignore
# android signing — never commit
*.jks
*.keystore
android/keystore.properties
```

> Alternatively, don't configure Gradle signing at all and instead build a signed
> bundle through **Android Studio → Build → Generate Signed Bundle**, picking the
> keystore in the dialog. The Gradle route above is better for repeatable/CI
> builds; the Studio route is fine for occasional manual releases.

---

## The deployment flow

```mermaid
flowchart TD
    S1["1 · Bump versionCode / versionName<br/>android/app/build.gradle"] --> S2["2 · npm run android:sync<br/>(build web + copy into android/ + patch)"]
    S2 --> S3["3 · ./gradlew bundleRelease<br/>→ app-release.aab (signed)"]
    S3 --> S4["4 · Upload to a Play test track<br/>(Internal testing)"]
    S4 --> S5["5 · Test on a real phone"]
    S5 -->|bug found| S1
    S5 -->|looks good| S6["6 · Promote to Production<br/>+ exact-alarm declaration"]
    S6 --> S7["7 · Google review → live"]
```

---

## Step-by-step: build a release bundle

### 1. Bump the version

Every upload needs a **`versionCode` strictly higher than the last release on
Play** (the last TWA upload counts). `versionName` is the human label users see.

In `android/app/build.gradle`:

```gradle
versionCode 2          // must be > the last version on Play
versionName "1.1.0"    // any human-readable string
```

> `versionCode` is Play's ordering number — Play refuses an upload whose code is
> ≤ an existing one on that track. `versionName` has no ordering meaning.

### 2. Build the web app and sync it in

```bash
npm run android:sync
```

This runs `npm run build`, `cap sync android`, and re-applies
`scripts/android-patch.mjs` (tones + manifest). **Always** go through this
script rather than `cap sync` alone, or the tones/permissions won't be in place.

### 3. Build the signed `.aab`

```bash
cd android
./gradlew bundleRelease
```

Output:

```
android/app/build/outputs/bundle/release/app-release.aab
```

> We ship an **`.aab`** (Android App Bundle), not an `.apk`. Play generates
> optimized per-device APKs from it — smaller downloads — which is why Play App
> Signing exists. `.aab` and `.apk` are git-ignored (`android/.gitignore`).

Confirm it's signed with the right key before uploading:

```bash
# fingerprint should match an entry in public/.well-known/assetlinks.json
keytool -printcert -jarfile app/build/outputs/bundle/release/app-release.aab
```

---

## Step-by-step: upload to Play Console

1. Open the **[Play Console](https://play.google.com/console)** → **Sadhana
   Tracker** (`com.aalprep.sadhana`).
2. Left nav → **Testing → Internal testing** (for the first run — see
   [Release tracks](#release-tracks-test-before-production)) → **Create new
   release**.
3. Under **App bundles**, upload `app-release.aab`.
4. Fill in **Release name** (e.g. `1.1.0 (2)`) and **Release notes**.
5. **Save → Review release → Start rollout to Internal testing**.
6. **Exact-alarm declaration:** Play will ask why the app uses
   `SCHEDULE_EXACT_ALARM`. The honest, approvable answer: it is an **alarm /
   reminder** app — the reminders must fire at an exact time even when the device
   is idle. Declare that use case.

---

## Release tracks (test before production)

Don't upload straight to Production. Play has promotion tracks — use the earliest
one that fits, then promote the *same* build upward.

```mermaid
flowchart LR
    I["Internal testing<br/>(up to 100 testers,<br/>live in minutes)"] --> C["Closed testing<br/>(opt-in group)"]
    C --> O["Open testing<br/>(public beta)"]
    O --> P["Production<br/>(everyone)"]
```

- **Internal testing** — fastest; a small tester list (e.g. the
  `sadhana-tracker-testers` Google Group). Use this to verify reminders + sign-in
  on a real phone.
- **Production** — full review (can take hours to days), then live to all users.

Promote a build with **Promote release** — no rebuild needed; the reviewed `.aab`
moves up a track.

---

## Everyday workflow

For iterating on the app locally (no release):

```bash
npm run android:sync   # rebuild web, copy into android/, re-apply the patch
npm run android:open   # open in Android Studio → Run ▶ on a phone/emulator
```

The three Capacitor scripts (`package.json`):

| Script | Does |
| --- | --- |
| `npm run android:add`  | `cap add android` + patch — one-time project generation |
| `npm run android:sync` | `npm run build` + `cap sync android` + patch — after any web change |
| `npm run android:open` | `cap open android` — launch Android Studio |

---

## Testing reminders on a real phone

Emulators are unreliable for locked-screen alarms — **use a real phone**:

1. Sign in with Google → should leave to the browser and return signed in.
2. Profile → **Reminders** → turn on notifications → allow; if prompted, tap
   **"Allow exact alarms"**.
3. Set a reminder **2 minutes ahead**, close the app, lock the phone → it should
   ring with the chosen tone. Change the tone and repeat.
4. **Reboot the phone** → reminders should still fire (that's what
   `RECEIVE_BOOT_COMPLETED` is for).

---

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| *"Your Android App Bundle is signed with the wrong key."* | Signed with an unregistered upload key. Use the original keystore, or request an upload key reset (see [Signing](#signing--play-app-signing)). |
| *"Version code N has already been used."* | Bump `versionCode` higher than every prior upload. |
| `bundleRelease` produces an **unsigned** bundle | No `signingConfig` on the release build type — wire up `keystore.properties` (see [Signing](#signing--play-app-signing)). |
| Reminders don't ring when locked | "Allow exact alarms" not granted, or battery optimization is killing the app. Also confirm the tones are in `res/raw` (re-run `npm run android:sync`). |
| Google sign-in errors / doesn't return | The redirect URL `com.aalprep.sadhana://auth-callback` isn't in Supabase's allow-list, or the deep-link intent filter is missing from the manifest (re-run the sync). |
| Notification icon is a plain white circle | Add a monochrome `ic_stat_sadhana` to `res/drawable` and set `smallIcon` under `LocalNotifications` in `capacitor.config.ts`. |

---

## Glossary

- **`.aab` (Android App Bundle)** — the upload format. Play builds per-device
  `.apk`s from it. You never hand an `.aab` to a phone directly.
- **Play App Signing** — Google holds the *app signing key* and re-signs your
  uploads; you only hold the *upload key*.
- **Upload key** — the key *you* sign with; proves the upload is from you.
- **`versionCode`** — integer Play uses to order releases; each upload must be
  higher. **`versionName`** — the human-facing label.
- **Capacitor** — wraps the web `dist/` build in a native WebView and exposes
  native APIs (notifications, browser, app) to JS.
- **Deep link** — the `com.aalprep.sadhana://…` URL scheme the OS routes back
  into the app after system-browser sign-in.

---

## Not in this step

A full alarm-clock mode (rings through silent mode, full-screen over the lock
screen until dismissed) needs a small custom plugin — step 4 of
`docs/NATIVE_ALARM_PLAN.md`. **iOS is not set up.**
