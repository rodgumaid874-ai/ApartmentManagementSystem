import { SAMPLE_STORAGE_KEY, type Repository } from "./repository";
import { createSampleDatabase } from "@/lib/sample-data";
import {
  assignTenant,
  endContract,
  recordPayment,
  saveRoom,
  saveTenant,
  syncPeriods,
} from "@/lib/operations";
import type { Database } from "@/lib/types";

/**
 * Sample repository: in-browser data that is saved to localStorage so the
 * preview behaves like a real app. It never touches Supabase.
 */

function persist(db: Database) {
  try {
    localStorage.setItem(SAMPLE_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Storage may be unavailable (private mode); the app still works in memory.
  }
}

function read(): Database | null {
  try {
    const raw = localStorage.getItem(SAMPLE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Database;
    if (!Array.isArray(parsed.rooms)) return null;
    return parsed;
  } catch {
    return null;
  }
}

let memory: Database | null = null;

function current(): Database {
  if (memory) return memory;
  const stored = read();
  memory = syncPeriods(stored ?? createSampleDatabase());
  persist(memory);
  return memory;
}

export function createSampleRepository(): Repository {
  return {
    mode: "sample",
    async load() {
      return current();
    },
    async saveRoom(input, roomId) {
      memory = saveRoom(current(), input, roomId);
      persist(memory);
    },
    async saveTenant(input, tenantId) {
      const result = saveTenant(current(), input, tenantId);
      memory = result.db;
      persist(memory);
      return result.tenantId;
    },
    async assignTenant(input) {
      memory = assignTenant(current(), input);
      persist(memory);
    },
    async endContract(contractId, endDate) {
      memory = endContract(current(), contractId, endDate);
      persist(memory);
    },
    async recordPayment(input, recordedBy) {
      memory = recordPayment(current(), input, recordedBy);
      persist(memory);
    },
    async updateProfile(userId, values) {
      const db = current();
      memory = {
        ...db,
        users: db.users.map((user) =>
          user.id === userId
            ? { ...user, full_name: values.full_name, email: values.email }
            : user,
        ),
      };
      persist(memory);
    },
    async reset() {
      try {
        localStorage.removeItem(SAMPLE_STORAGE_KEY);
      } catch {
        // Storage may be unavailable; the reset still applies in memory.
      }
      memory = syncPeriods(createSampleDatabase());
      persist(memory);
    },
  };
}

