import type { CapacitorConfig } from "@capacitor/cli";

// Native Android shell (replaces the PWABuilder TWA). Same package id as the TWA
// so the existing Play listing and upload key keep working — see
// docs/NATIVE_ALARM_PLAN.md and docs/ANDROID_BUILD.md.
const config: CapacitorConfig = {
  appId: "com.aalprep.sadhana",
  appName: "Sadhana Tracker",
  // The bundled Vite build; the app runs from local files, not the website.
  webDir: "dist",
  android: {
    // The WebView must not be debuggable in release builds.
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    LocalNotifications: {
      iconColor: "#ea580c",
    },
  },
};

export default config;
