import { createClient } from "@supabase/supabase-js";

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

/** Sample records are development fixtures and must be requested explicitly. */
export const useSampleData = import.meta.env.VITE_USE_SAMPLE_DATA === "true";

export type DataMode = "supabase" | "sample" | "unconfigured";

export const dataMode: DataMode = isSupabaseConfigured
  ? "supabase"
  : useSampleData
    ? "sample"
    : "unconfigured";

export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
