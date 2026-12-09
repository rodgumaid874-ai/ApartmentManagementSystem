/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  /** New projects: the public publishable key (sb_publishable_…). */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  /** Older projects: the legacy anon key, retired by Supabase in early 2027. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  readonly VITE_USE_SAMPLE_DATA?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
