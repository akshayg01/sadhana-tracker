/** Deep link Supabase sends the browser back to after Google sign-in in the
 *  Android app. Must be listed under Supabase → Auth → URL Configuration →
 *  Redirect URLs, and match the intent-filter in AndroidManifest.xml. */
export const NATIVE_REDIRECT = "com.aalprep.sadhana://auth-callback";

export interface AuthCallback {
  code?: string; // PKCE flow
  accessToken?: string; // implicit flow
  refreshToken?: string;
  error?: string;
}

/** Pull the auth result out of the callback deep link. Supabase puts it in the
 *  query string (PKCE) or the fragment (implicit), so read both. */
export function parseAuthCallback(url: string): AuthCallback {
  const hashAt = url.indexOf("#");
  const beforeHash = hashAt === -1 ? url : url.slice(0, hashAt);
  const queryAt = beforeHash.indexOf("?");
  const params = new URLSearchParams(queryAt === -1 ? "" : beforeHash.slice(queryAt + 1));
  if (hashAt !== -1) {
    new URLSearchParams(url.slice(hashAt + 1)).forEach((v, k) => params.set(k, v));
  }
  const get = (k: string) => params.get(k) ?? undefined;
  return {
    code: get("code"),
    accessToken: get("access_token"),
    refreshToken: get("refresh_token"),
    error: get("error_description") ?? get("error"),
  };
}
