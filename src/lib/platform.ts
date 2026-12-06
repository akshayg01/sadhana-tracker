import { Capacitor } from "@capacitor/core";

/** True inside the Capacitor Android app; false on the website / PWA. */
export const isNative = Capacitor.isNativePlatform();
