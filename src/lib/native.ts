// Native-only glue for the Capacitor Android app: Google sign-in via the system
// browser + deep link, and the hardware back button. Everything here is a no-op
// on the website.
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { isNative, NATIVE_AUTH_REDIRECT } from "./platform";
import { supabase } from "./supabase";

/** Start Google sign-in. On the web this redirects the page as before; in the
 *  app it opens the system browser and finishes in handleAuthRedirect. */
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
    options: { redirectTo: NATIVE_AUTH_REDIRECT, skipBrowserRedirect: true },
  });
  if (error) return error.message;
  if (!data.url) return "Could not start Google sign-in.";
  await Browser.open({ url: data.url });
  return null;
}

/** Pull `code` (PKCE) or tokens (implicit fallback) out of the deep link. */
export function parseAuthRedirect(url: string): {
  code?: string;
  accessToken?: string;
  refreshToken?: string;
  error?: string;
} {
  const u = new URL(url);
  const hash = new URLSearchParams(u.hash.replace(/^#/, ""));
  const get = (k: string) => u.searchParams.get(k) ?? hash.get(k) ?? undefined;
  return {
    code: get("code"),
    accessToken: get("access_token"),
    refreshToken: get("refresh_token"),
    error: get("error_description") ?? get("error"),
  };
}

async function handleAuthRedirect(url: string) {
  if (!url.startsWith(NATIVE_AUTH_REDIRECT)) return;
  await Browser.close().catch(() => {});
  const p = parseAuthRedirect(url);
  if (p.error) {
    console.warn("Sign-in failed:", p.error);
    return;
  }
  if (p.code) {
    await supabase.auth.exchangeCodeForSession(p.code);
  } else if (p.accessToken && p.refreshToken) {
    await supabase.auth.setSession({ access_token: p.accessToken, refresh_token: p.refreshToken });
  }
  // useSession picks the new session up through onAuthStateChange.
}

let started = false;

/** Call once at startup (src/main.tsx). */
export function initNative() {
  if (!isNative || started) return;
  started = true;

  void App.addListener("appUrlOpen", ({ url }) => {
    void handleAuthRedirect(url);
  });

  // Android back button: walk back through hash routes, then leave the app.
  void App.addListener("backButton", ({ canGoBack }) => {
    if (canGoBack && window.location.hash && window.location.hash !== "#/record") {
      window.history.back();
    } else {
      void App.exitApp();
    }
  });
}
