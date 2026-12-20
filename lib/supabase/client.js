import { createBrowserClient } from "@supabase/ssr";
import { accountCookieOptions } from "../../app/_lib/gkgAccountAccess.mjs";

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error(
      "Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  // GKG: browser session and passkey options
  return createBrowserClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: accountCookieOptions(typeof window !== "undefined" ? window.location.protocol : undefined),
    auth: {
      persistSession: true,
      experimental: { passkey: process.env.NEXT_PUBLIC_GKG_PASSKEYS === "1" },
    },
  });
}