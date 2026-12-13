import { Capacitor } from "@capacitor/core";

/** True inside the Capacitor Android app; false on the website / PWA. */
export const isNative = Capacitor.isNativePlatform();

/** Deep link Google sign-in returns to inside the native app. Must also be
 *  listed under Supabase → Authentication → URL Configuration → Redirect URLs,
 *  and matches the intent filter added by scripts/android-patch.mjs. */
export const NATIVE_AUTH_REDIRECT = "com.aalprep.sadhana://auth-callback";
