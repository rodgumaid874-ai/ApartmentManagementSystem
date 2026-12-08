import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import type {
  AssignTenantInput,
  Database,
  PaymentInput,
  RoomInput,
  TenantInput,
} from "@/lib/types";
import type { Repository } from "./repository";
import { createSampleRepository } from "./sampleRepository";
import { createSupabaseRepository } from "./supabaseRepository";
import { isSupabaseConfigured } from "./supabaseClient";

/**
 * Loads all rental records once and exposes the actions that change them.
 * The repository is either the real Supabase backend or the in-browser
 * sample backend, chosen at startup by the environment variables.
 */

const EMPTY_DATABASE: Database = {
  users: [],
  rooms: [],
  tenants: [],
  contracts: [],
  periods: [],
  payments: [],
};

interface DataContextValue {
  data: Database;
  loading: boolean;
  error: string | null;
  mode: "sample" | "supabase";
  refresh: () => Promise<void>;
  saveRoom: (input: RoomInput, roomId?: string) => Promise<void>;
  saveTenant: (input: TenantInput, tenantId?: string) => Promise<string>;
  assignTenant: (input: AssignTenantInput) => Promise<void>;
  endContract: (contractId: string, endDate: string) => Promise<void>;
  recordPayment: (input: PaymentInput, recordedBy: string | null) => Promise<void>;
  updateProfile: (userId: string, values: { full_name: string; email: string }) => Promise<void>;
  resetSampleData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [repo] = useState<Repository>(() =>
    isSupabaseConfigured ? createSupabaseRepository() : createSampleRepository(),
  );
  const [data, setData] = useState<Database>(EMPTY_DATABASE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setData(await repo.load());
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load records.");
    }
  }, [repo]);

  useEffect(() => {
    let cancelled = false;

    repo
      .load()
      .then((records) => {
        if (!cancelled) setData(records);
      })
      .catch((caught: unknown) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Could not load records.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [repo]);

  /** Runs a write, then reloads so every screen shows the saved records. */
  const run = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      const result = await action();
      await refresh();
      return result;
    },
    [refresh],
  );

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      loading,
      error,
      mode: repo.mode,
      refresh,
      saveRoom: (input, roomId) => run(() => repo.saveRoom(input, roomId)),
      saveTenant: (input, tenantId) => run(() => repo.saveTenant(input, tenantId)),
      assignTenant: (input) => run(() => repo.assignTenant(input)),
      endContract: (contractId, endDate) => run(() => repo.endContract(contractId, endDate)),
      recordPayment: (input, recordedBy) => run(() => repo.recordPayment(input, recordedBy)),
      updateProfile: (userId, values) => run(() => repo.updateProfile(userId, values)),
      resetSampleData: async () => {
        await repo.reset?.();
        await refresh();
      },
    }),
    [data, loading, error, repo, refresh, run],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used inside DataProvider");
  return context;
}
