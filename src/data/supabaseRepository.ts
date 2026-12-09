import type { Repository } from "./repository";
import { supabase } from "./supabaseClient";
import { addMonths, dueDateFor } from "@/lib/format";
import type {
  AssignTenantInput,
  Database,
  PaymentInput,
  RentalContract,
  RoomInput,
  TenantInput,
} from "@/lib/types";

/**
 * Supabase repository. All reads and writes go through the public key (publishable,
 * or the legacy anon key) plus the signed-in administrator's JWT, so Row Level
 * Security applies to every query. Secret / service-role keys are never used in the
 * browser.
 */

function client() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

function raise(message: string, fallback: string): never {
  throw new Error(message || fallback);
}

async function loadAll(): Promise<Database> {
  const db = client();

  const [users, rooms, tenants, contracts, periods, payments] = await Promise.all([
    db.from("users").select("*").order("created_at"),
    db.from("rooms").select("*").order("room_number"),
    db.from("tenants").select("*").order("full_name"),
    db.from("rental_contracts").select("*").order("start_date", { ascending: false }),
    db.from("rental_periods").select("*").order("period_year").order("period_month"),
    db.from("payments").select("*").order("payment_date", { ascending: false }),
  ]);

  if (users.error) raise(users.error.message, "Could not load administrator profile.");
  if (rooms.error) raise(rooms.error.message, "Could not load rooms.");
  if (tenants.error) raise(tenants.error.message, "Could not load tenants.");
  if (contracts.error) raise(contracts.error.message, "Could not load rental agreements.");
  if (periods.error) raise(periods.error.message, "Could not load rental periods.");
  if (payments.error) raise(payments.error.message, "Could not load payments.");

  return {
    users: users.data ?? [],
    rooms: rooms.data ?? [],
    tenants: tenants.data ?? [],
    contracts: contracts.data ?? [],
    periods: periods.data ?? [],
    payments: payments.data ?? [],
  };
}

/** Creates this month's rental period for every active contract that lacks one. */
async function ensureCurrentPeriods() {
  const db = client();
  const { data: contracts, error } = await db
    .from("rental_contracts")
    .select("*")
    .eq("status", "active");
  if (error) return;

  const { data: periods } = await db.from("rental_periods").select("rental_contract_id, period_year, period_month");
  const existing = new Set(
    (periods ?? []).map((p) => `${p.rental_contract_id}:${p.period_year}-${p.period_month}`),
  );

  const now = new Date();
  const rows: Record<string, unknown>[] = [];

  for (const contract of (contracts ?? []) as RentalContract[]) {
    const start = new Date(contract.start_date);
    let cursor = { year: start.getFullYear(), month: start.getMonth() + 1 };
    let guard = 0;
    while (
      (cursor.year < now.getFullYear() ||
        (cursor.year === now.getFullYear() && cursor.month <= now.getMonth() + 1)) &&
      guard < 240
    ) {
      const key = `${contract.id}:${cursor.year}-${cursor.month}`;
      if (!existing.has(key)) {
        rows.push({
          rental_contract_id: contract.id,
          period_month: cursor.month,
          period_year: cursor.year,
          amount_due: contract.monthly_rent,
          due_date: dueDateFor(cursor.year, cursor.month, contract.due_day),
        });
        existing.add(key);
      }
      cursor = addMonths(cursor.year, cursor.month, 1);
      guard += 1;
    }
  }

  if (rows.length > 0) {
    await db
      .from("rental_periods")
      .upsert(rows, { onConflict: "rental_contract_id,period_year,period_month", ignoreDuplicates: true });
  }
}

export function createSupabaseRepository(): Repository {
  return {
    mode: "supabase",
    async load() {
      await ensureCurrentPeriods();
      return loadAll();
    },
    async saveRoom(input: RoomInput, roomId?: string) {
      const db = client();
      if (roomId) {
        const { error } = await db
          .from("rooms")
          .update({
            room_number: input.room_number.trim(),
            description: input.description.trim(),
            monthly_rent: input.monthly_rent,
            status: input.status,
          })
          .eq("id", roomId);
        if (error) raise(error.message, "Could not save the room.");
        return;
      }
      const { error } = await db.from("rooms").insert({
        room_number: input.room_number.trim(),
        description: input.description.trim(),
        monthly_rent: input.monthly_rent,
        status: input.status,
      });
      if (error) raise(error.message, "Could not create the room.");
    },
    async saveTenant(input: TenantInput, tenantId?: string) {
      const db = client();
      const payload = {
        full_name: input.full_name.trim(),
        contact_number: input.contact_number.trim(),
        address: input.address.trim(),
        emergency_contact: input.emergency_contact.trim(),
      };
      if (tenantId) {
        const { error } = await db.from("tenants").update(payload).eq("id", tenantId);
        if (error) raise(error.message, "Could not save the tenant.");
        return tenantId;
      }
      const { data, error } = await db.from("tenants").insert(payload).select("id").single();
      if (error || !data) raise(error?.message ?? "", "Could not register the tenant.");
      return data.id;
    },
    async assignTenant(input: AssignTenantInput) {
      const db = client();
      const { data: contract, error } = await db
        .from("rental_contracts")
        .insert({
          tenant_id: input.tenant_id,
          room_id: input.room_id,
          start_date: input.start_date,
          monthly_rent: input.monthly_rent,
          due_day: input.due_day,
          security_deposit: input.security_deposit,
          advance_payment: input.advance_payment,
          status: "active",
        })
        .select()
        .single();

      if (error || !contract) {
        raise(
          error?.message ?? "",
          "Could not create the rental agreement. The room may already be occupied.",
        );
      }

      const { error: roomError } = await db
        .from("rooms")
        .update({ status: "occupied" })
        .eq("id", input.room_id);
      if (roomError) raise(roomError.message, "Could not update the room status.");

      const start = new Date(input.start_date);
      const now = new Date();
      const months =
        (now.getFullYear() - start.getFullYear()) * 12 +
        (now.getMonth() + 1 - (start.getMonth() + 1));

      const rows: Record<string, unknown>[] = [];
      const monthCount = months < 0 ? -1 : Math.min(months, 18);
      for (let offset = 0; offset <= monthCount; offset += 1) {
        const cursor = addMonths(start.getFullYear(), start.getMonth() + 1, offset);
        rows.push({
          rental_contract_id: contract.id,
          period_month: cursor.month,
          period_year: cursor.year,
          amount_due: input.monthly_rent,
          due_date: dueDateFor(cursor.year, cursor.month, input.due_day),
        });
      }
      if (rows.length > 0) {
        const { error: periodError } = await db.from("rental_periods").insert(rows);
        if (periodError) raise(periodError.message, "Could not create the rental periods.");
      }
    },
    async endContract(contractId: string, endDate: string) {
      const db = client();
      const { data: contract, error: readError } = await db
        .from("rental_contracts")
        .select("room_id")
        .eq("id", contractId)
        .single();
      if (readError) raise(readError.message, "Could not read the rental agreement.");

      const { error } = await db
        .from("rental_contracts")
        .update({ status: "ended", end_date: endDate })
        .eq("id", contractId);
      if (error) raise(error.message, "Could not end the rental agreement.");

      if (contract?.room_id) {
        const { error: roomError } = await db
          .from("rooms")
          .update({ status: "available" })
          .eq("id", contract.room_id);
        if (roomError) raise(roomError.message, "Could not update the room status.");
      }
    },
    async recordPayment(input: PaymentInput, recordedBy: string | null) {
      const db = client();
      const { error } = await db.from("payments").insert({
        rental_period_id: input.rental_period_id,
        amount_paid: input.amount_paid,
        payment_date: input.payment_date,
        payment_method: input.payment_method,
        reference_number: input.reference_number?.trim() || null,
        notes: input.notes?.trim() || null,
        recorded_by: recordedBy,
      });
      if (error) raise(error.message, "Could not record the payment.");
    },
    async updateProfile(userId, values) {
      const db = client();
      const { error } = await db
        .from("users")
        .update({ full_name: values.full_name, email: values.email })
        .eq("id", userId);
      if (error) raise(error.message, "Could not save the administrator profile.");
    },
  };
}
