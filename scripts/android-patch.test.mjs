import { describe, expect, it } from "vitest";
import { patchManifest, rawName, SCHEME } from "./android-patch.mjs";

const MANIFEST = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="@string/app_name">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
    <uses-permission android:name="android.permission.INTERNET" />
</manifest>
`;

describe("rawName", () => {
  it("makes res/raw-safe names", () => {
    expect(rawName("chant-chant-chant-1.mp3")).toBe("chant_chant_chant_1.mp3");
    expect(rawName("Prabhupada-Message.MP3")).toBe("prabhupada_message.mp3");
  });
});

describe("patchManifest", () => {
  it("adds permissions and the sign-in deep link inside the activity", () => {
    const out = patchManifest(MANIFEST);
    expect(out).toContain('android.permission.POST_NOTIFICATIONS');
    expect(out).toContain('android.permission.SCHEDULE_EXACT_ALARM');
    expect(out).toContain(`android:scheme="${SCHEME}"`);
    expect(out.indexOf(SCHEME)).toBeLessThan(out.indexOf("</activity>"));
    expect(out.trim().endsWith("</manifest>")).toBe(true);
  });

  it("is idempotent", () => {
    const once = patchManifest(MANIFEST);
    expect(patchManifest(once)).toBe(once);
  });
});
