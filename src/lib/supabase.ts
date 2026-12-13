import { createClient } from "@supabase/supabase-js";
import { isNative } from "./platform";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local");
}

// The website keeps the default (implicit) flow it has always used. The native
// app uses PKCE: Google sign-in happens in the system browser (Google blocks
// sign-in inside an embedded WebView) and comes back by deep link with a one-time
// code, which src/lib/native.ts exchanges for a session.
export const supabase = createClient(
  supabaseUrl,
  supabaseKey,
  isNative ? { auth: { flowType: "pkce", detectSessionInUrl: false } } : undefined
);
