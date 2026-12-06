// Android-shell glue: Google sign-in through the system browser, and the
// hardware back button.
//
// Google refuses OAuth inside an embedded WebView, so in the app the sign-in page
// opens in a Chrome Custom Tab and comes back through a deep link
// (NATIVE_REDIRECT), which we turn into a Supabase session here.

import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { NATIVE_REDIRECT, parseAuthCallback } from "./authCallback";
import { isNative } from "./platform";
import { supabase } from "./supabase";

/** Start Google sign-in. Returns an error message, or null once it is under way. */
export async function signInWithGoogle(): Promise<string | null> {
  if (!isNative) {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    return error?.message ?? null;
  }
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true },
  });
  if (error) return error.message;
  await Browser.open({ url: data.url });
  return null;
}

async function completeSignIn(url: string): Promise<void> {
  const cb = parseAuthCallback(url);
  await Browser.close().catch(() => {});
  if (cb.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(cb.code);
    if (error) console.error("Sign-in failed:", error.message);
  } else if (cb.accessToken && cb.refreshToken) {
    const { error } = await supabase.auth.setSession({
      access_token: cb.accessToken,
      refresh_token: cb.refreshToken,
    });
    if (error) console.error("Sign-in failed:", error.message);
  } else if (cb.error) {
    console.error("Sign-in failed:", cb.error);
  }
}

/** Call once at startup. No-op on the web. */
export function initNativeApp(): void {
  if (!isNative) return;

  void App.addListener("appUrlOpen", ({ url }) => {
    if (url.startsWith(NATIVE_REDIRECT)) void completeSignIn(url);
  });

  // Back walks the hash-router history, and leaves the app from the first screen.
  void App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack) window.history.back();
    else void App.exitApp();
  });
}
