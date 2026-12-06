// Copies the reminder clips from public/audio into the Android project's
// res/raw, where notification channels load their sound from. public/audio stays
// the single source of truth; res/raw is generated (and git-ignored).
//
// Android resource names allow only [a-z0-9_], so hyphens become underscores —
// keep in step with rawSoundName() in src/lib/reminders.ts.

import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "public", "audio");
const dest = join(root, "android", "app", "src", "main", "res", "raw");

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });

let count = 0;
for (const file of readdirSync(src)) {
  if (!file.endsWith(".mp3")) continue;
  const name = file.replace(/-/g, "_");
  if (!/^[a-z][a-z0-9_]*\.mp3$/.test(name)) {
    throw new Error(`"${file}" is not a valid Android resource name (use lowercase letters, digits, hyphens)`);
  }
  copyFileSync(join(src, file), join(dest, name));
  count++;
}
console.log(`Copied ${count} reminder clips to android/app/src/main/res/raw`);
