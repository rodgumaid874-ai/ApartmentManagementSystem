/**
 * Read-only helpers that turn stored records into what the screens show:
 * rent per month with its derived status, occupancy counts and tenant totals.
 * Nothing in this file writes data.
 */
import type {
  Database,
  Payment,
  PaymentStatus,
  RentalContract,
  RentalPeriod,
  Room,
  Tenant,
} from "./types";
import { amountPaid, balanceOf, statusOf } from "./status";
import { monthKey } from "./format";

export interface PeriodView {
  period: RentalPeriod;
  contract: RentalContract;
  tenant: Tenant;
  room: Room;
  payments: Payment[];
  paid: number;
  balance: number;
  status: PaymentStatus;
}

export function buildPeriodViews(data: Database): PeriodView[] {
  const tenantById = new Map(data.tenants.map((t) => [t.id, t]));
  const roomById = new Map(data.rooms.map((r) => [r.id, r]));
  const contractById = new Map(data.contracts.map((c) => [c.id, c]));
  const paymentsByPeriod = new Map<string, Payment[]>();
  for (const payment of data.payments) {
    const list = paymentsByPeriod.get(payment.rental_period_id) ?? [];
    list.push(payment);
    paymentsByPeriod.set(payment.rental_period_id, list);
  }

  const views: PeriodView[] = [];
  for (const period of data.periods) {
    const contract = contractById.get(period.rental_contract_id);
    if (!contract) continue;
    const tenant = tenantById.get(contract.tenant_id);
    const room = roomById.get(contract.room_id);
    if (!tenant || !room) continue;
    const payments = (paymentsByPeriod.get(period.id) ?? []).sort((a, b) =>
      a.payment_date.localeCompare(b.payment_date),
    );
    views.push({
      period,
      contract,
      tenant,
      room,
      payments,
      paid: amountPaid(period.id, data.payments),
      balance: balanceOf(period, data.payments),
      status: statusOf(period, data.payments),
    });
  }

  return views.sort((a, b) =>
    b.period.period_year - a.period.period_year ||
    b.period.period_month - a.period.period_month ||
    a.room.room_number.localeCompare(b.room.room_number),
  );
}

export function periodsForMonth(data: Database, year: number, month: number): PeriodView[] {
  return buildPeriodViews(data).filter(
    (view) => view.period.period_year === year && view.period.period_month === month,
  );
}

export function paymentsInMonth(data: Database, year: number, month: number): Payment[] {
  const prefix = monthKey(year, month);
  return data.payments
    .filter((payment) => payment.payment_date.startsWith(prefix))
    .sort((a, b) => b.payment_date.localeCompare(a.payment_date));
}

export interface TenantSummary {
  tenant: Tenant;
  contract?: RentalContract;
  room?: Room;
  active: boolean;
  periods: PeriodView[];
  totalPaid: number;
  outstanding: number;
  lastPaymentDate: string | null;
}

export function buildTenantSummaries(data: Database): TenantSummary[] {
  const views = buildPeriodViews(data);
  return data.tenants
    .map<TenantSummary>((tenant) => {
      const contract = data.contracts
        .filter((candidate) => candidate.tenant_id === tenant.id)
        .sort((a, b) => b.start_date.localeCompare(a.start_date))[0];
      const room = contract ? data.rooms.find((r) => r.id === contract.room_id) : undefined;
      const tenantPeriods = views.filter((view) => view.contract.tenant_id === tenant.id);
      const totalPaid = tenantPeriods.reduce((sum, view) => sum + view.paid, 0);
      const outstanding = tenantPeriods.reduce((sum, view) => sum + view.balance, 0);
      const paymentDates = tenantPeriods
        .flatMap((view) => view.payments.map((payment) => payment.payment_date))
        .sort();
      const lastPaymentDate = paymentDates.length > 0 ? paymentDates[paymentDates.length - 1] : null;

      return {
        tenant,
        contract,
        room,
        active: contract?.status === "active",
        periods: tenantPeriods,
        totalPaid,
        outstanding,
        lastPaymentDate,
      };
    })
    .sort((a, b) => {
      if (a.active !== b.active) return a.active ? -1 : 1;
      return a.tenant.full_name.localeCompare(b.tenant.full_name);
    });
}

export interface OccupancySummary {
  total: number;
  occupied: number;
  available: number;
  maintenance: number;
  rate: number;
}

export function occupancy(data: Database): OccupancySummary {
  const total = data.rooms.length;
  const occupied = data.rooms.filter((room) => room.status === "occupied").length;
  const available = data.rooms.filter((room) => room.status === "available").length;
  const maintenance = data.rooms.filter((room) => room.status === "maintenance").length;
  return {
    total,
    occupied,
    available,
    maintenance,
    rate: total === 0 ? 0 : Math.round((occupied / total) * 100),
  };
}

export interface MonthSummary {
  charged: number;
  collectedForMonth: number;
  receivedInMonth: number;
  outstanding: number;
  periodCount: number;
  paidCount: number;
  partialCount: number;
  unpaidCount: number;
  overdueCount: number;
}

export function monthSummary(data: Database, year: number, month: number): MonthSummary {
  const views = periodsForMonth(data, year, month);
  const charged = views.reduce((sum, view) => sum + Number(view.period.amount_due), 0);
  const collectedForMonth = views.reduce((sum, view) => sum + view.paid, 0);
  const outstanding = views.reduce((sum, view) => sum + view.balance, 0);
  const receivedInMonth = paymentsInMonth(data, year, month).reduce(
    (sum, payment) => sum + Number(payment.amount_paid),
    0,
  );

  return {
    charged,
    collectedForMonth,
    receivedInMonth,
    outstanding,
    periodCount: views.length,
    paidCount: views.filter((view) => view.status === "paid").length,
    partialCount: views.filter((view) => view.status === "partial").length,
    unpaidCount: views.filter((view) => view.status === "unpaid").length,
    overdueCount: views.filter((view) => view.status === "overdue").length,
  };
}

/** Total balance owed across every unpaid rental period, for active tenants. */
export function totalOutstanding(data: Database): number {
  return buildPeriodViews(data)
    .filter((view) => view.contract.status === "active")
    .reduce((sum, view) => sum + view.balance, 0);
}

/** Collections for the last `count` months, oldest first. */
export function collectionsByMonth(data: Database, count: number) {
  const now = new Date();
  const months: { year: number; month: number; label: string; total: number }[] = [];
  for (let index = count - 1; index >= 0; index -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const total = paymentsInMonth(data, year, month).reduce(
      (sum, payment) => sum + Number(payment.amount_paid),
      0,
    );
    months.push({
      year,
      month,
      label: date.toLocaleDateString("en-PH", { month: "short" }),
      total,
    });
  }
  return months;
}
