import { daysFromToday, parseISODate, startOfToday } from "./format";
import type {
  Payment,
  PaymentMethod,
  PaymentStatus,
  RentalContract,
  RentalPeriod,
  RoomStatus,
} from "./types";

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  gcash: "GCash",
  bank_transfer: "Bank Transfer",
  other: "Other",
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badge: string; dot: string; helper: string }
> = {
  paid: {
    label: "Paid",
    badge: "bg-success/10 text-success border-success/20",
    dot: "bg-success",
    helper: "Fully settled for this month.",
  },
  partial: {
    label: "Partially Paid",
    badge: "bg-warning/10 text-warning-dark border-warning/30",
    dot: "bg-warning",
    helper: "Something was paid, but a balance remains.",
  },
  unpaid: {
    label: "Unpaid",
    badge: "bg-slate-100 text-muted border-line",
    dot: "bg-slate-400",
    helper: "Nothing recorded yet and the due date is coming up.",
  },
  overdue: {
    label: "Overdue",
    badge: "bg-error/10 text-error border-error/20",
    dot: "bg-error",
    helper: "The due date has passed and a balance remains.",
  },
};

export const ROOM_STATUS_META: Record<
  RoomStatus,
  { label: string; badge: string }
> = {
  available: { label: "Available", badge: "bg-success/10 text-success border-success/20" },
  occupied: { label: "Occupied", badge: "bg-royal-light text-royal-dark border-royal/30" },
  maintenance: {
    label: "Under Maintenance",
    badge: "bg-warning/10 text-warning-dark border-warning/30",
  },
};

function paymentsForPeriod(periodId: string, payments: Payment[]): Payment[] {
  return payments.filter((payment) => payment.rental_period_id === periodId);
}

export function amountPaid(periodId: string, payments: Payment[]): number {
  return paymentsForPeriod(periodId, payments).reduce(
    (total, payment) => total + Number(payment.amount_paid),
    0,
  );
}

export function balanceOf(period: RentalPeriod, payments: Payment[]): number {
  const paid = amountPaid(period.id, payments);
  return Math.max(0, round2(Number(period.amount_due) - paid));
}

/**
 * Payment status is always derived from the amount due, the payment
 * transactions and the due date — never read from a stored flag.
 */
export function statusOf(
  period: RentalPeriod,
  payments: Payment[],
  today: Date = startOfToday(),
): PaymentStatus {
  const paid = amountPaid(period.id, payments);
  const due = Number(period.amount_due);

  if (paid >= due - 0.005) return "paid";

  const dueDate = parseISODate(period.due_date);
  if (dueDate && dueDate.getTime() < today.getTime()) return "overdue";

  return paid > 0 ? "partial" : "unpaid";
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function activeContractForRoom(
  roomId: string,
  contracts: RentalContract[],
): RentalContract | undefined {
  return contracts.find((contract) => contract.status === "active" && contract.room_id === roomId);
}

export function activeContractForTenant(
  tenantId: string,
  contracts: RentalContract[],
): RentalContract | undefined {
  return contracts.find(
    (contract) => contract.status === "active" && contract.tenant_id === tenantId,
  );
}

/** Human friendly "due in 7 days" / "5 days late" text. */
export function dueHint(dueDate: string): { text: string; tone: "muted" | "warning" | "error" } {
  const diff = daysFromToday(dueDate);
  if (diff === 0) return { text: "Due today", tone: "warning" };
  if (diff > 0) {
    return {
      text: diff === 1 ? "Due tomorrow" : `Due in ${diff} days`,
      tone: diff <= 5 ? "warning" : "muted",
    };
  }
  const late = Math.abs(diff);
  return {
    text: late === 1 ? "1 day late" : `${late} days late`,
    tone: "error",
  };
}
