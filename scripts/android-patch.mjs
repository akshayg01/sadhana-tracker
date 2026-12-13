// Run after `cap add android` / `cap sync android` (see package.json scripts).
// Idempotent. It:
//   1. copies the reminder tones from public/audio into res/raw (lowercase,
//      underscores — Android's rule) so notification channels can play them;
//   2. adds the notification / exact-alarm permissions to AndroidManifest.xml;
//   3. adds the deep-link intent filter Google sign-in returns to.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const SCHEME = "com.aalprep.sadhana";

export const PERMISSIONS = [
  "android.permission.POST_NOTIFICATIONS",
  "android.permission.SCHEDULE_EXACT_ALARM",
  "android.permission.RECEIVE_BOOT_COMPLETED",
  "android.permission.WAKE_LOCK",
];

/** "chant-chant-chant-1.mp3" → "chant_chant_chant_1.mp3" (matches rawSoundName). */
export function rawName(file) {
  const dot = file.lastIndexOf(".");
  const base = file.slice(0, dot).replace(/[^a-z0-9]/gi, "_").toLowerCase();
  return `${base}${file.slice(dot).toLowerCase()}`;
}

/** Add missing <uses-permission> lines and the auth deep-link intent filter. */
export function patchManifest(xml) {
  let out = xml;
  for (const p of PERMISSIONS) {
    if (!out.includes(`"${p}"`)) {
      out = out.replace(/(\n\s*<\/manifest>)/, `\n    <uses-permission android:name="${p}" />$1`);
    }
  }
  if (!out.includes(`android:scheme="${SCHEME}"`)) {
    const filter = [
      "",
      "            <intent-filter>",
      '                <action android:name="android.intent.action.VIEW" />',
      '                <category android:name="android.intent.category.DEFAULT" />',
      '                <category android:name="android.intent.category.BROWSABLE" />',
      `                <data android:scheme="${SCHEME}" android:host="auth-callback" />`,
      "            </intent-filter>",
    ].join("\n");
    // Insert inside the launcher activity (the first </activity>).
    const i = out.indexOf("</activity>");
    if (i === -1) throw new Error("AndroidManifest.xml has no <activity> to add the sign-in link to");
    const lineStart = out.lastIndexOf("\n", i);
    out = out.slice(0, lineStart) + filter + out.slice(lineStart);
  }
  return out;
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const appMain = join(root, "android", "app", "src", "main");
  if (!existsSync(appMain)) {
    console.error("android/ not found — run `npm run android:add` first.");
    process.exit(1);
  }

  const audioDir = join(root, "public", "audio");
  const rawDir = join(appMain, "res", "raw");
  mkdirSync(rawDir, { recursive: true });
  let copied = 0;
  for (const f of readdirSync(audioDir)) {
    if (!f.toLowerCase().endsWith(".mp3")) continue;
    copyFileSync(join(audioDir, f), join(rawDir, rawName(f)));
    copied++;
  }

  const manifestPath = join(appMain, "AndroidManifest.xml");
  const before = readFileSync(manifestPath, "utf8");
  const after = patchManifest(before);
  if (after !== before) writeFileSync(manifestPath, after);

  console.log(`android-patch: ${copied} tones in res/raw; manifest ${after === before ? "already up to date" : "updated"}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
