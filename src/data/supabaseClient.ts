import { createClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();

// Supabase retires the legacy "anon" key in early 2027. New projects only show a
// publishable key, so read that first and fall back to the anon key for older ones.
const publishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

const publicKey = publishableKey || anonKey;

/** Which variable supplied the public key. Shown in Settings and the setup screen. */
export type PublicKeyVariable = "VITE_SUPABASE_PUBLISHABLE_KEY" | "VITE_SUPABASE_ANON_KEY" | null;

export const publicKeyVariable: PublicKeyVariable = publishableKey
  ? "VITE_SUPABASE_PUBLISHABLE_KEY"
  : anonKey
    ? "VITE_SUPABASE_ANON_KEY"
    : null;

export const isSupabaseConfigured = Boolean(url && publicKey);

/** Sample records are development fixtures and must be requested explicitly. */
export const useSampleData = import.meta.env.VITE_USE_SAMPLE_DATA === "true";

export type DataMode = "supabase" | "sample" | "unconfigured";

export const dataMode: DataMode = isSupabaseConfigured
  ? "supabase"
  : useSampleData
    ? "sample"
    : "unconfigured";

export const supabase = isSupabaseConfigured
  ? createClient(url!, publicKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
