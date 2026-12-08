import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { AdminUser } from "@/lib/types";
import { authErrorMessage } from "@/lib/authMessages";
import { SAMPLE_ADMIN } from "@/lib/sample-data";
import { isSupabaseConfigured, supabase } from "./supabaseClient";

const SESSION_KEY = "tahanan.session.v1";

interface AuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  mode: "sample" | "supabase";
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateLocalUser: (values: { full_name: string; email: string }) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readLocalSession(): AdminUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  } catch {
    return null;
  }
}

function writeLocalSession(user: AdminUser | null) {
  try {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore storage failures
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      if (!isSupabaseConfigured) {
        const session = readLocalSession();
        if (!cancelled) {
          setUser(session);
          setLoading(false);
        }
        return;
      }

      const client = supabase!;
      const { data } = await client.auth.getSession();
      const session = data.session;

      if (session?.user) {
        const { data: profile } = await client
          .from("users")
          .select("*")
          .eq("id", session.user.id)
          .maybeSingle();

        // An account without administrator access must not stay signed in:
        // RLS would hide every record, which looks like an empty app.
        if (profile?.is_admin !== true) {
          await client.auth.signOut();
          if (!cancelled) setLoading(false);
          return;
        }

        if (!cancelled) {
          setUser({
            id: session.user.id,
            full_name:
              profile?.full_name ??
              (session.user.user_metadata?.full_name as string | undefined) ??
              session.user.email ??
              "Administrator",
            email: session.user.email ?? "",
            created_at: session.user.created_at ?? new Date().toISOString(),
          });
        }
      }
      if (!cancelled) setLoading(false);
    }

    bootstrap();

    if (isSupabaseConfigured) {
      const { data: listener } = supabase!.auth.onAuthStateChange((_event, session) => {
        if (!session?.user) setUser(null);
      });
      return () => {
        cancelled = true;
        listener.subscription.unsubscribe();
      };
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      const normalized = email.trim().toLowerCase();
      if (normalized !== SAMPLE_ADMIN.email || password !== SAMPLE_ADMIN.password) {
        throw new Error("Incorrect email or password. Please try again.");
      }
      const demoUser: AdminUser = {
        id: "sample-admin",
        full_name: SAMPLE_ADMIN.full_name,
        email: SAMPLE_ADMIN.email,
        created_at: new Date().toISOString(),
      };
      writeLocalSession(demoUser);
      setUser(demoUser);
      return;
    }

    const { data, error } = await supabase!.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      throw new Error(authErrorMessage(error.message, "Could not sign in. Please try again."));
    }
    if (data.user) {
      const { data: profile } = await supabase!
        .from("users")
        .select("*")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profile?.is_admin !== true) {
        await supabase!.auth.signOut();
        throw new Error(
          `This account does not have administrator access yet. In Supabase, run: update public.users set is_admin = true where email = '${data.user.email}';`,
        );
      }

      setUser({
        id: data.user.id,
        full_name: profile?.full_name ?? data.user.email ?? "Administrator",
        email: data.user.email ?? "",
        created_at: data.user.created_at ?? new Date().toISOString(),
      });
    }
  }, []);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured) {
      await supabase!.auth.signOut();
    }
    writeLocalSession(null);
    setUser(null);
  }, []);

  const updateLocalUser = useCallback((values: { full_name: string; email: string }) => {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, ...values };
      writeLocalSession(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      mode: (isSupabaseConfigured ? "supabase" : "sample") as "sample" | "supabase",
      signIn,
      signOut,
      updateLocalUser,
    }),
    [user, loading, signIn, signOut, updateLocalUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
