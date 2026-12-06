import type { CapacitorConfig } from "@capacitor/cli";

// Native Android shell. Same package id as the existing Play listing (the TWA),
// so this ships as an update to it rather than a new app.
const config: CapacitorConfig = {
  appId: "com.aalprep.sadhana",
  appName: "Sadhana Tracker",
  webDir: "dist",
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_reminder",
      iconColor: "#ea580c",
    },
  },
};

export default config;
