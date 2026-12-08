import { addMonths, dueDateFor, todayISO } from "./format";
import type {
  AssignTenantInput,
  Database,
  Payment,
  PaymentInput,
  RentalPeriod,
  Room,
  RoomInput,
  Tenant,
  TenantInput,
} from "./types";
import { uid } from "./utils";

export class ValidationError extends Error {}

/**
 * Pure operations over the in-memory database shape.
 * The Supabase adapter performs the equivalent writes in PostgreSQL.
 */

/** Ensures every active contract has a rental period up to the current month. */
export function syncPeriods(db: Database): Database {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const existing = new Set(
    db.periods.map((p) => `${p.rental_contract_id}:${p.period_year}-${p.period_month}`),
  );
  const newPeriods: RentalPeriod[] = [];

  for (const contract of db.contracts) {
    if (contract.status !== "active") continue;
    const start = new Date(contract.start_date);
    const startYear = start.getFullYear();
    const startMonth = start.getMonth() + 1;

    let cursor = { year: startYear, month: startMonth };
    // Walk month by month from the contract start to the current month.
    let guard = 0;
    while (
      (cursor.year < currentYear ||
        (cursor.year === currentYear && cursor.month <= currentMonth)) &&
      guard < 240
    ) {
      const key = `${contract.id}:${cursor.year}-${cursor.month}`;
      if (!existing.has(key)) {
        newPeriods.push({
          id: uid(),
          rental_contract_id: contract.id,
          period_month: cursor.month,
          period_year: cursor.year,
          amount_due: contract.monthly_rent,
          due_date: dueDateFor(cursor.year, cursor.month, contract.due_day),
          created_at: new Date().toISOString(),
        });
        existing.add(key);
      }
      cursor = addMonths(cursor.year, cursor.month, 1);
      guard += 1;
    }
  }

  if (newPeriods.length === 0) return db;
  return { ...db, periods: [...db.periods, ...newPeriods] };
}

export function saveRoom(db: Database, input: RoomInput, roomId?: string): Database {
  const roomNumber = input.room_number.trim();
  if (!roomNumber) throw new ValidationError("Room number is required.");
  if (input.monthly_rent <= 0) throw new ValidationError("Monthly rent must be greater than zero.");

  const duplicate = db.rooms.find(
    (room) => room.room_number.toLowerCase() === roomNumber.toLowerCase() && room.id !== roomId,
  );
  if (duplicate) throw new ValidationError(`Room ${roomNumber} already exists.`);

  const now = new Date().toISOString();

  if (roomId) {
    const room = db.rooms.find((candidate) => candidate.id === roomId);
    if (!room) throw new ValidationError("Room not found.");
    const hasActiveTenant = db.contracts.some(
      (contract) => contract.status === "active" && contract.room_id === roomId,
    );
    if (hasActiveTenant && input.status !== "occupied") {
      throw new ValidationError(
        "This room still has an active tenant. End the rental agreement before changing its status.",
      );
    }
    if (!hasActiveTenant && input.status === "occupied") {
      throw new ValidationError("Assign a tenant to this room instead of marking it occupied.");
    }

    return {
      ...db,
      rooms: db.rooms.map((candidate) =>
        candidate.id === roomId
          ? {
              ...candidate,
              room_number: roomNumber,
              description: input.description.trim(),
              monthly_rent: input.monthly_rent,
              status: input.status,
              updated_at: now,
            }
          : candidate,
      ),
    };
  }

  if (input.status === "occupied") {
    throw new ValidationError("A new room starts as available or under maintenance.");
  }

  const room: Room = {
    id: uid(),
    room_number: roomNumber,
    description: input.description.trim(),
    monthly_rent: input.monthly_rent,
    status: input.status,
    created_at: now,
    updated_at: now,
  };
  return { ...db, rooms: [...db.rooms, room] };
}

function validateTenant(input: TenantInput) {
  if (!input.full_name.trim()) throw new ValidationError("Tenant name is required.");
  if (!input.contact_number.trim()) throw new ValidationError("Contact number is required.");
  if (!/^[0-9+\-()\s]{7,20}$/.test(input.contact_number.trim())) {
    throw new ValidationError("Enter a valid contact number, e.g. 0917 555 0142.");
  }
}

export function saveTenant(
  db: Database,
  input: TenantInput,
  tenantId?: string,
): { db: Database; tenantId: string } {
  validateTenant(input);
  const now = new Date().toISOString();

  if (tenantId) {
    if (!db.tenants.some((tenant) => tenant.id === tenantId)) {
      throw new ValidationError("Tenant not found.");
    }
    return {
      db: {
        ...db,
        tenants: db.tenants.map((tenant) =>
          tenant.id === tenantId ? { ...tenant, ...input, updated_at: now } : tenant,
        ),
      },
      tenantId,
    };
  }

  const id = uid();
  const tenant: Tenant = {
    id,
    full_name: input.full_name.trim(),
    contact_number: input.contact_number.trim(),
    address: input.address.trim(),
    emergency_contact: input.emergency_contact.trim(),
    created_at: now,
    updated_at: now,
  };
  return { db: { ...db, tenants: [...db.tenants, tenant] }, tenantId: id };
}

export function assignTenant(db: Database, input: AssignTenantInput): Database {
  const room = db.rooms.find((candidate) => candidate.id === input.room_id);
  if (!room) throw new ValidationError("Choose a room for this tenant.");
  if (room.status === "maintenance") {
    throw new ValidationError("This room is under maintenance. Set it to available first.");
  }
  if (room.status === "occupied" || db.contracts.some((c) => c.status === "active" && c.room_id === room.id)) {
    throw new ValidationError(`Room ${room.room_number} already has an active tenant.`);
  }
  if (
    db.contracts.some(
      (contract) => contract.status === "active" && contract.tenant_id === input.tenant_id,
    )
  ) {
    throw new ValidationError("This tenant already has an active rental agreement.");
  }
  if (!input.start_date) throw new ValidationError("Rental start date is required.");
  if (input.monthly_rent <= 0) throw new ValidationError("Monthly rent must be greater than zero.");
  if (input.due_day < 1 || input.due_day > 31) {
    throw new ValidationError("Payment due day must be between 1 and 31.");
  }

  const now = new Date().toISOString();
  const contractId = uid();
  const contract = {
    id: contractId,
    tenant_id: input.tenant_id,
    room_id: input.room_id,
    start_date: input.start_date,
    end_date: null,
    monthly_rent: input.monthly_rent,
    due_day: input.due_day,
    security_deposit: input.security_deposit,
    advance_payment: input.advance_payment,
    status: "active" as const,
    created_at: now,
  };

  const start = new Date(input.start_date);
  const nowDate = new Date();
  const monthsSinceStart =
    (nowDate.getFullYear() - start.getFullYear()) * 12 +
    (nowDate.getMonth() + 1 - (start.getMonth() + 1));

  const periods: RentalPeriod[] = [];
  // A future move-in date has no rent record yet.
  const monthCount = monthsSinceStart < 0 ? -1 : Math.min(monthsSinceStart, 18);
  for (let offset = 0; offset <= monthCount; offset += 1) {
    const cursor = addMonths(start.getFullYear(), start.getMonth() + 1, offset);
    periods.push({
      id: uid(),
      rental_contract_id: contractId,
      period_month: cursor.month,
      period_year: cursor.year,
      amount_due: input.monthly_rent,
      due_date: dueDateFor(cursor.year, cursor.month, input.due_day),
      created_at: now,
    });
  }

  return {
    ...db,
    contracts: [...db.contracts, contract],
    periods: [...db.periods, ...periods],
    rooms: db.rooms.map((candidate) =>
      candidate.id === room.id
        ? { ...candidate, status: "occupied" as const, updated_at: now }
        : candidate,
    ),
  };
}

export function endContract(db: Database, contractId: string, endDate: string): Database {
  const contract = db.contracts.find((candidate) => candidate.id === contractId);
  if (!contract) throw new ValidationError("Rental agreement not found.");
  if (contract.status === "ended") throw new ValidationError("This agreement has already ended.");
  if (!endDate) throw new ValidationError("End date is required.");
  if (endDate < contract.start_date) {
    throw new ValidationError("End date cannot be before the rental start date.");
  }

  const now = new Date().toISOString();
  const endMonth = endDate.slice(0, 7);

  // Periods dated after the end month are removed; earlier history is kept.
  const keptPeriods = db.periods.filter(
    (period) =>
      period.rental_contract_id !== contractId ||
      `${period.period_year}-${String(period.period_month).padStart(2, "0")}` <= endMonth,
  );
  const keptPeriodIds = new Set(keptPeriods.map((period) => period.id));

  return {
    ...db,
    contracts: db.contracts.map((candidate) =>
      candidate.id === contractId
        ? { ...candidate, status: "ended" as const, end_date: endDate }
        : candidate,
    ),
    rooms: db.rooms.map((candidate) =>
      candidate.id === contract.room_id && candidate.status !== "maintenance"
        ? { ...candidate, status: "available" as const, updated_at: now }
        : candidate,
    ),
    periods: keptPeriods,
    payments: db.payments.filter((payment) => keptPeriodIds.has(payment.rental_period_id)),
  };
}

export function recordPayment(
  db: Database,
  input: PaymentInput,
  recordedBy: string | null,
): Database {
  const period = db.periods.find((candidate) => candidate.id === input.rental_period_id);
  if (!period) throw new ValidationError("Rental period not found.");
  if (!(input.amount_paid > 0)) throw new ValidationError("Enter the amount that was paid.");
  if (input.amount_paid > 1_000_000) throw new ValidationError("That amount looks too large.");
  if (!input.payment_date) throw new ValidationError("Payment date is required.");
  if (input.payment_date > todayISO()) {
    throw new ValidationError("Payment date cannot be in the future.");
  }

  const payment: Payment = {
    id: uid(),
    rental_period_id: input.rental_period_id,
    amount_paid: Math.round(input.amount_paid * 100) / 100,
    payment_date: input.payment_date,
    payment_method: input.payment_method,
    reference_number: input.reference_number?.trim() || null,
    notes: input.notes?.trim() || null,
    created_at: new Date().toISOString(),
    recorded_by: recordedBy,
  };

  return { ...db, payments: [...db.payments, payment] };
}
