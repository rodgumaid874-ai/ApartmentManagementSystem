import { addMonths, dueDateFor, toISODate } from "./format";
import type {
  Database,
  Payment,
  PaymentMethod,
  RentalContract,
  RentalPeriod,
  Room,
  Tenant,
} from "./types";

/**
 * SAMPLE DATA — for preview only.
 *
 * This dataset is generated in the browser and never sent to Supabase.
 * When VITE_SUPABASE_URL and a public key (VITE_SUPABASE_PUBLISHABLE_KEY, or the
 * legacy VITE_SUPABASE_ANON_KEY) are configured the app switches to the real
 * database and this file is not used.
 */

const now = new Date();
const CURRENT_YEAR = now.getFullYear();
const CURRENT_MONTH = now.getMonth() + 1;

function iso(date: Date): string {
  return toISODate(date);
}

function daysAgo(days: number): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
  return iso(date);
}

function monthsAgoISODate(months: number, day: number): string {
  const target = addMonths(CURRENT_YEAR, CURRENT_MONTH, -months);
  const lastDay = new Date(target.year, target.month, 0).getDate();
  return iso(new Date(target.year, target.month - 1, Math.min(day, lastDay)));
}

interface RoomSeed {
  number: string;
  description: string;
  rent: number;
  status: Room["status"];
}

const ROOM_SEEDS: RoomSeed[] = [
  { number: "101", description: "Ground floor · single room · own bathroom", rent: 3200, status: "occupied" },
  { number: "102", description: "Ground floor · single room · own bathroom", rent: 3200, status: "occupied" },
  { number: "103", description: "Ground floor · corner room · extra window", rent: 3500, status: "occupied" },
  { number: "104", description: "Ground floor · corner room · extra window", rent: 3500, status: "occupied" },
  { number: "105", description: "Ground floor · single room · shared CR", rent: 2800, status: "available" },
  { number: "106", description: "Ground floor · single room · shared CR", rent: 2800, status: "occupied" },
  { number: "107", description: "Ground floor · single room · own bathroom", rent: 3000, status: "available" },
  { number: "108", description: "Ground floor · near the gate · own bathroom", rent: 3000, status: "occupied" },
  { number: "201", description: "Second floor · wide room · own bathroom", rent: 4000, status: "occupied" },
  { number: "202", description: "Second floor · wide room · own bathroom", rent: 4000, status: "occupied" },
  { number: "203", description: "Second floor · corner room · balcony", rent: 4200, status: "occupied" },
  { number: "204", description: "Second floor · corner room · balcony", rent: 4200, status: "occupied" },
  { number: "205", description: "Second floor · single room · repainting", rent: 3600, status: "maintenance" },
  { number: "206", description: "Second floor · single room · own bathroom", rent: 3600, status: "occupied" },
  { number: "207", description: "Second floor · single room · shared CR", rent: 3800, status: "available" },
  { number: "208", description: "Second floor · end room · own bathroom", rent: 3800, status: "occupied" },
];

interface TenantSeed {
  name: string;
  contact: string;
  address: string;
  emergency: string;
  /** null for former tenants */
  assignment: {
    room: string;
    rent: number;
    dueDay: number;
    startMonthsAgo: number;
  } | null;
  endedMonthsAgo?: number;
  endedRoom?: string;
  endedRent?: number;
}

const TENANT_SEEDS: TenantSeed[] = [
  {
    name: "Maria Santos",
    contact: "0917 555 0142",
    address: "Purok 2, Brgy. San Isidro, Cebu City",
    emergency: "Rosa Santos · 0918 220 4411",
    assignment: { room: "101", rent: 3200, dueDay: 5, startMonthsAgo: 14 },
  },
  {
    name: "Jose Reyes",
    contact: "0919 448 7720",
    address: "Brgy. Lahug, Cebu City",
    emergency: "Ana Reyes · 0932 118 6620",
    assignment: { room: "102", rent: 3200, dueDay: 10, startMonthsAgo: 11 },
  },
  {
    name: "Andrea Cruz",
    contact: "0921 330 9915",
    address: "Mandaue City",
    emergency: "Pedro Cruz · 0921 330 9916",
    assignment: { room: "103", rent: 3500, dueDay: 5, startMonthsAgo: 9 },
  },
  {
    name: "Mark Villanueva",
    contact: "0935 771 2284",
    address: "Brgy. Talamban, Cebu City",
    emergency: "Liza Villanueva · 0935 771 2285",
    assignment: { room: "104", rent: 3500, dueDay: 15, startMonthsAgo: 7 },
  },
  {
    name: "Luzviminda Garcia",
    contact: "0916 220 4478",
    address: "Brgy. Mabolo, Cebu City",
    emergency: "Rico Garcia · 0916 220 4479",
    assignment: { room: "106", rent: 2800, dueDay: 20, startMonthsAgo: 12 },
  },
  {
    name: "Carlo Mendoza",
    contact: "0927 884 1123",
    address: "Lapu-Lapu City",
    emergency: "Tess Mendoza · 0927 884 1124",
    assignment: { room: "108", rent: 3000, dueDay: 10, startMonthsAgo: 10 },
  },
  {
    name: "Jennylyn Ramos",
    contact: "0918 665 3390",
    address: "Brgy. Guadalupe, Cebu City",
    emergency: "Ben Ramos · 0918 665 3391",
    assignment: { room: "201", rent: 4000, dueDay: 5, startMonthsAgo: 8 },
  },
  {
    name: "Rodolfo Bautista",
    contact: "0945 112 7788",
    address: "Brgy. Banilad, Cebu City",
    emergency: "Celia Bautista · 0945 112 7789",
    assignment: { room: "202", rent: 4000, dueDay: 15, startMonthsAgo: 6 },
  },
  {
    name: "Kristine Aquino",
    contact: "0906 334 5521",
    address: "Talisay City",
    emergency: "Nestor Aquino · 0906 334 5522",
    assignment: { room: "203", rent: 4200, dueDay: 25, startMonthsAgo: 5 },
  },
  {
    name: "Emmanuel Navarro",
    contact: "0917 998 7733",
    address: "Brgy. Kamputhaw, Cebu City",
    emergency: "Grace Navarro · 0917 998 7734",
    assignment: { room: "204", rent: 4200, dueDay: 10, startMonthsAgo: 13 },
  },
  {
    name: "Divina Torres",
    contact: "0933 456 1120",
    address: "Brgy. Tisa, Cebu City",
    emergency: "Lito Torres · 0933 456 1121",
    assignment: { room: "208", rent: 3800, dueDay: 15, startMonthsAgo: 2 },
  },
  {
    name: "Paolo Salazar",
    contact: "0920 778 6642",
    address: "Brgy. Pardo, Cebu City",
    emergency: "Mila Salazar · 0920 778 6643",
    assignment: { room: "206", rent: 3600, dueDay: 20, startMonthsAgo: 3 },
  },
  {
    name: "Bernadette Lim",
    contact: "0917 223 8890",
    address: "Brgy. Basak, Cebu City",
    emergency: "Henry Lim · 0917 223 8891",
    assignment: null,
    endedMonthsAgo: 2,
    endedRoom: "107",
    endedRent: 3000,
  },
  {
    name: "Arturo Domingo",
    contact: "0918 447 2210",
    address: "Brgy. Apas, Cebu City",
    emergency: "Nena Domingo · 0918 447 2211",
    assignment: null,
    endedMonthsAgo: 3,
    endedRoom: "208",
    endedRent: 3800,
  },
];

const METHODS: PaymentMethod[] = ["cash", "gcash", "bank_transfer", "cash", "gcash"];

function methodFor(index: number): PaymentMethod {
  return METHODS[index % METHODS.length];
}

function referenceFor(method: PaymentMethod, index: number): string | null {
  if (method === "gcash") return `GC-${(483920 + index * 137).toString()}`;
  if (method === "bank_transfer") return `BPI-${(77120 + index * 219).toString()}`;
  return null;
}

/** Deterministic 0..1 value so the sample is stable between reloads. */
function noise(seed: number): number {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return value - Math.floor(value);
}

function buildPeriodsAndPayments(
  contract: RentalContract,
  tenantIndex: number,
): { periods: RentalPeriod[]; payments: Payment[] } {
  const periods: RentalPeriod[] = [];
  const payments: Payment[] = [];

  const start = new Date(contract.start_date);
  const startYear = start.getFullYear();
  const startMonth = start.getMonth() + 1;

  const monthsSinceStart =
    (CURRENT_YEAR - startYear) * 12 + (CURRENT_MONTH - startMonth) + 1;

  for (let offset = 0; offset < Math.min(monthsSinceStart, 18); offset += 1) {
    const target = addMonths(startYear, startMonth, offset);
    const monthsAgo =
      (CURRENT_YEAR - target.year) * 12 + (CURRENT_MONTH - target.month);
    if (monthsAgo < 0) continue;

    const period: RentalPeriod = {
      id: `sample-period-${contract.id}-${target.year}-${target.month}`,
      rental_contract_id: contract.id,
      period_month: target.month,
      period_year: target.year,
      amount_due: contract.monthly_rent,
      due_date: dueDateFor(target.year, target.month, contract.due_day),
      created_at: monthsAgoISODate(monthsAgo, 1),
    };
    periods.push(period);

    // Older months are settled; the last two months show realistic variety.
    let portion = 1;
    if (monthsAgo === 1) {
      if (tenantIndex % 5 === 0) portion = 0;
      else if (tenantIndex % 4 === 1) portion = 0.5;
    } else if (monthsAgo === 0) {
      if (tenantIndex % 3 === 0) portion = 0;
      else if (tenantIndex % 3 === 1) portion = 0.6;
    }

    if (portion === 0) continue;

    const method = methodFor(tenantIndex + monthsAgo);
    const amount = Math.round((contract.monthly_rent * portion) / 100) * 100;
    const paidDayOffset = 1 + Math.floor(noise(tenantIndex * 7 + monthsAgo) * 3);

    let paymentDate: string;
    if (monthsAgo === 0) {
      paymentDate = daysAgo(portion === 1 ? 6 : 3);
    } else {
      paymentDate = daysAgo(monthsAgo * 30 + Math.max(0, 20 - contract.due_day) + paidDayOffset);
    }

    payments.push({
      id: `sample-payment-${contract.id}-${target.year}-${target.month}`,
      rental_period_id: period.id,
      amount_paid: amount,
      payment_date: paymentDate,
      payment_method: method,
      reference_number: referenceFor(method, tenantIndex * 3 + monthsAgo),
      notes:
        portion < 1
          ? "Partial payment — balance to follow."
          : monthsAgo === 0
            ? "Paid in advance."
            : null,
      created_at: `${paymentDate}T09:00:00`,
      recorded_by: "Elena Dela Cruz",
    });
  }

  return { periods, payments };
}

export function createSampleDatabase(): Database {
  const rooms: Room[] = ROOM_SEEDS.map((seed, index) => ({
    id: `sample-room-${seed.number}`,
    room_number: seed.number,
    description: seed.description,
    monthly_rent: seed.rent,
    status: seed.status,
    created_at: monthsAgoISODate(24 + index, 1),
    updated_at: daysAgo(10 + index),
  }));

  const tenants: Tenant[] = TENANT_SEEDS.map((seed, index) => ({
    id: `sample-tenant-${index + 1}`,
    full_name: seed.name,
    contact_number: seed.contact,
    address: seed.address,
    emergency_contact: seed.emergency,
    created_at: monthsAgoISODate(seed.assignment?.startMonthsAgo ?? (seed.endedMonthsAgo ?? 6) + 12, 1),
    updated_at: daysAgo(20 + index),
  }));

  const contracts: RentalContract[] = [];
  const periods: RentalPeriod[] = [];
  const payments: Payment[] = [];

  TENANT_SEEDS.forEach((seed, index) => {
    const tenant = tenants[index];
    const roomNumber = seed.assignment?.room ?? seed.endedRoom!;
    const room = rooms.find((candidate) => candidate.room_number === roomNumber)!;
    const rent = seed.assignment?.rent ?? seed.endedRent!;

    if (seed.assignment) {
      const contract: RentalContract = {
        id: `sample-contract-${index + 1}`,
        tenant_id: tenant.id,
        room_id: room.id,
        start_date: monthsAgoISODate(seed.assignment.startMonthsAgo, 1),
        end_date: null,
        monthly_rent: rent,
        due_day: seed.assignment.dueDay,
        security_deposit: rent,
        advance_payment: rent,
        status: "active",
        created_at: monthsAgoISODate(seed.assignment.startMonthsAgo, 1),
      };
      contracts.push(contract);
      const built = buildPeriodsAndPayments(contract, index);
      periods.push(...built.periods);
      payments.push(...built.payments);
      return;
    }

    const endedMonthsAgo = seed.endedMonthsAgo ?? 2;
    const startMonthsAgo = endedMonthsAgo + 8;
    const contract: RentalContract = {
      id: `sample-contract-${index + 1}`,
      tenant_id: tenant.id,
      room_id: room.id,
      start_date: monthsAgoISODate(startMonthsAgo, 1),
      end_date: monthsAgoISODate(endedMonthsAgo, 28),
      monthly_rent: rent,
      due_day: 10,
      security_deposit: rent,
      advance_payment: rent,
      status: "ended",
      created_at: monthsAgoISODate(startMonthsAgo, 1),
    };
    contracts.push(contract);

    // History for former tenants: all periods fully paid.
    for (let offset = 0; offset < 8; offset += 1) {
      const target = addMonths(CURRENT_YEAR, CURRENT_MONTH, -startMonthsAgo + offset);
      const period: RentalPeriod = {
        id: `sample-period-${contract.id}-${target.year}-${target.month}`,
        rental_contract_id: contract.id,
        period_month: target.month,
        period_year: target.year,
        amount_due: rent,
        due_date: dueDateFor(target.year, target.month, contract.due_day),
        created_at: iso(new Date(target.year, target.month - 1, 1)),
      };
      periods.push(period);
      const method = methodFor(index + offset);
      payments.push({
        id: `sample-payment-${contract.id}-${target.year}-${target.month}`,
        rental_period_id: period.id,
        amount_paid: rent,
        payment_date: iso(new Date(target.year, target.month - 1, Math.min(contract.due_day, 28))),
        payment_method: method,
        reference_number: referenceFor(method, index * 11 + offset),
        notes: offset === 7 ? "Final month before moving out." : null,
        created_at: iso(new Date(target.year, target.month - 1, Math.min(contract.due_day, 28))),
        recorded_by: "Elena Dela Cruz",
      });
    }
  });

  return {
    users: [
      {
        id: "sample-admin",
        full_name: "Elena Dela Cruz",
        email: "admin@tahanan.ph",
        created_at: monthsAgoISODate(30, 1),
      },
    ],
    rooms,
    tenants,
    contracts,
    periods,
    payments,
  };
}

export const SAMPLE_ADMIN = {
  email: "admin@tahanan.ph",
  password: "tahanan123",
  full_name: "Elena Dela Cruz",
};
