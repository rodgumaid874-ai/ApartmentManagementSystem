import type {
  AssignTenantInput,
  Database,
  PaymentInput,
  RoomInput,
  TenantInput,
} from "@/lib/types";

export type DataMode = "sample" | "supabase";

export interface Repository {
  mode: DataMode;
  load(): Promise<Database>;
  saveRoom(input: RoomInput, roomId?: string): Promise<void>;
  saveTenant(input: TenantInput, tenantId?: string): Promise<string>;
  assignTenant(input: AssignTenantInput): Promise<void>;
  endContract(contractId: string, endDate: string): Promise<void>;
  recordPayment(input: PaymentInput, recordedBy: string | null): Promise<void>;
  updateProfile(userId: string, values: { full_name: string; email: string }): Promise<void>;
  reset?(): Promise<void>;
}

export const SAMPLE_STORAGE_KEY = "tahanan.sample.db.v1";
