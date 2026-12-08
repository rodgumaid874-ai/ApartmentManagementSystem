/**
 * Philippine peso and date formatting used across the app. Dates are handled
 * as plain "YYYY-MM-DD" strings so a rent due date never shifts by timezone.
 */

const pesoFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const pesoWholeFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Philippine peso, e.g. ₱3,500. Centavos are only shown when the amount
 * actually has them, so a page never mixes ₱3,500 and ₱3,500.00.
 */
export function peso(amount: number, opts: { whole?: boolean } = {}): string {
  const value = Number.isFinite(amount) ? amount : 0;
  if (opts.whole) return pesoWholeFormatter.format(value);
  return Number.isInteger(value) ? pesoWholeFormatter.format(value) : pesoFormatter.format(value);
}

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function monthName(month: number): string {
  return MONTHS[month - 1] ?? "";
}

/** "December 8, 2026" — Philippine long date convention. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = parseISODate(iso);
  if (!date) return "—";
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** "Dec 8, 2026" for tables and dense lists. */
export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = parseISODate(iso);
  if (!date) return "—";
  return `${MONTHS_SHORT[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatMonthYear(month: number, year: number): string {
  return `${monthName(month)} ${year}`;
}

/** Parses YYYY-MM-DD as a local date (avoids UTC shifting the day). */
export function parseISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) {
    const fallback = new Date(iso);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Whole days from today to `iso`. Negative means the date already passed. */
export function daysFromToday(iso: string): number {
  const date = parseISODate(iso);
  if (!date) return 0;
  const ms = date.getTime() - startOfToday().getTime();
  return Math.round(ms / 86_400_000);
}

/** Builds a due date for a period, clamped to the last day of short months. */
export function dueDateFor(year: number, month: number, dueDay: number): string {
  const lastDay = new Date(year, month, 0).getDate();
  const day = Math.min(Math.max(dueDay, 1), lastDay);
  return toISODate(new Date(year, month - 1, day));
}

export function addMonths(year: number, month: number, delta: number) {
  const date = new Date(year, month - 1 + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

export function ordinal(day: number): string {
  const suffixes = ["th", "st", "nd", "rd"];
  const value = day % 100;
  return `${day}${suffixes[(value - 20) % 10] ?? suffixes[value] ?? suffixes[0]}`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}
