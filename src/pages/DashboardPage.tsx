import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  Building2,
  CalendarClock,
  CheckCircle2,
  DoorOpen,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";
import { useData } from "@/data/DataProvider";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  buildPeriodViews,
  collectionsByMonth,
  occupancy,
  paymentsInMonth,
  totalOutstanding,
  type PeriodView,
} from "@/lib/selectors";
import { formatDate, formatDateShort, formatMonthYear, monthName, peso, todayISO } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, dueHint } from "@/lib/status";
import { cn } from "@/lib/utils";

const ROOM_CHIP_STYLES: Record<string, string> = {
  occupied: "border-royal/30 bg-royal-light text-royal-dark",
  available: "border-success/30 bg-success/10 text-success",
  maintenance: "border-warning/40 bg-warning/10 text-warning-dark",
};

const ROOM_CHIP_LABELS: Record<"occupied" | "available" | "maintenance", string> = {
  occupied: "In use",
  available: "Free",
  maintenance: "Repair",
};

export function DashboardPage() {
  const { data } = useData();
  const navigate = useNavigate();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const views = useMemo(() => buildPeriodViews(data), [data]);
  const viewByPeriod = useMemo(() => new Map(views.map((v) => [v.period.id, v])), [views]);

  const occ = occupancy(data);
  const activeContracts = data.contracts.filter((contract) => contract.status === "active");
  const activeTenantCount = new Set(activeContracts.map((contract) => contract.tenant_id)).size;
  const collectedThisMonth = paymentsInMonth(data, year, month).reduce(
    (sum, payment) => sum + Number(payment.amount_paid),
    0,
  );
  const outstanding = totalOutstanding(data);
  const overdue = views.filter((view) => view.status === "overdue");
  const dueSoon = views
    .filter((view) => view.status !== "paid" && view.period.due_date >= todayISO())
    .sort((a, b) => a.period.due_date.localeCompare(b.period.due_date))
    .slice(0, 5);

  const recentPayments = [...data.payments]
    .sort((a, b) =>
      b.payment_date.localeCompare(a.payment_date) || b.created_at.localeCompare(a.created_at),
    )
    .slice(0, 6);

  const balancesByTenant = useMemo(() => {
    const map = new Map<
      string,
      { view: PeriodView; balance: number; months: Set<string>; oldestDue: string }
    >();
    for (const view of views) {
      if (view.contract.status !== "active" || view.balance <= 0) continue;
      const existing = map.get(view.tenant.id);
      const key = `${view.period.period_year}-${view.period.period_month}`;
      if (existing) {
        existing.balance += view.balance;
        existing.months.add(key);
        if (view.period.due_date < existing.oldestDue) existing.oldestDue = view.period.due_date;
      } else {
        map.set(view.tenant.id, {
          view,
          balance: view.balance,
          months: new Set([key]),
          oldestDue: view.period.due_date,
        });
      }
    }
    return [...map.values()].sort((a, b) => b.balance - a.balance).slice(0, 5);
  }, [views]);

  const collections = collectionsByMonth(data, 6);
  const maxCollection = Math.max(...collections.map((item) => item.total), 1);

  const sortedRooms = [...data.rooms].sort((a, b) => a.room_number.localeCompare(b.room_number));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`A quick look at ${monthName(month)} ${year}. Everything here is calculated from your saved records.`}
        actions={
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Button variant="secondary" className="w-full sm:w-auto" asChild>
              <Link to="/rooms">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                View rooms
              </Link>
            </Button>
            <Button className="w-full sm:w-auto" asChild>
              <Link to="/payments">
                <Wallet className="h-4 w-4" aria-hidden="true" />
                Record a payment
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total rooms"
          value={String(occ.total)}
          icon={Building2}
          tone="navy"
          note={`${occ.rate}% occupied right now`}
          onClick={() => navigate("/rooms")}
        />
        <StatCard
          label="Occupied rooms"
          value={String(occ.occupied)}
          icon={BedDouble}
          tone="royal"
          note="Rooms with an active tenant"
          onClick={() => navigate("/rooms")}
        />
        <StatCard
          label="Vacant rooms"
          value={String(occ.available)}
          icon={DoorOpen}
          tone="success"
          note={
            occ.maintenance > 0
              ? `${occ.maintenance} more under maintenance`
              : "Ready for a new tenant"
          }
          onClick={() => navigate("/rooms")}
        />
        <StatCard
          label="Active tenants"
          value={String(activeTenantCount)}
          icon={Users}
          tone="eggplant"
          note="Rentals currently running"
          onClick={() => navigate("/tenants")}
        />
        <StatCard
          label="Collected this month"
          value={peso(collectedThisMonth, { whole: true })}
          icon={Wallet}
          tone="success"
          note={`Payments dated in ${monthName(month)}`}
          onClick={() => navigate("/payments")}
        />
        <StatCard
          label="Outstanding balances"
          value={peso(outstanding, { whole: true })}
          icon={Receipt}
          tone={outstanding > 0 ? "error" : "success"}
          note={
            outstanding > 0
              ? "Unpaid rent across all active tenants"
              : "Every active tenant is fully paid"
          }
          onClick={() => navigate("/payments")}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Room occupancy</CardTitle>
              <p className="mt-1 text-sm text-muted">Tap a room to open room management.</p>
            </div>
            <div className="flex flex-wrap gap-3 text-[13px]">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="h-2.5 w-2.5 rounded-full bg-royal" aria-hidden="true" />
                Occupied {occ.occupied}
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden="true" />
                Vacant {occ.available}
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <span className="h-2.5 w-2.5 rounded-full bg-warning" aria-hidden="true" />
                Maintenance {occ.maintenance}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
              {occ.total > 0 ? (
                <>
                  <div
                    className="bg-royal"
                    style={{ width: `${(occ.occupied / occ.total) * 100}%` }}
                  />
                  <div
                    className="bg-success"
                    style={{ width: `${(occ.available / occ.total) * 100}%` }}
                  />
                  <div
                    className="bg-warning"
                    style={{ width: `${(occ.maintenance / occ.total) * 100}%` }}
                  />
                </>
              ) : null}
            </div>

            {sortedRooms.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  icon={Building2}
                  title="No rooms yet"
                  description="Add your first room to begin tracking occupancy and rent."
                  compact
                  action={
                    <Button asChild>
                      <Link to="/rooms">Add a room</Link>
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {sortedRooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => navigate("/rooms")}
                    className={cn(
                      "rounded-lg border px-2 py-3 text-center transition hover:shadow-card",
                      ROOM_CHIP_STYLES[room.status],
                    )}
                    title={room.description}
                  >
                    <span className="block text-base font-bold">{room.room_number}</span>
                    <span className="block text-[11px] font-medium uppercase tracking-wide opacity-80">
                      {ROOM_CHIP_LABELS[room.status]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Collections</CardTitle>
              <p className="mt-1 text-sm text-muted">Total received in the last 6 months.</p>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex h-40 items-end justify-between gap-2" role="img" aria-label="Monthly collections bar chart">
              {collections.map((item) => {
                const height = Math.max(6, Math.round((item.total / maxCollection) * 100));
                return (
                  <div
                    key={`${item.year}-${item.month}`}
                    className="flex h-full flex-1 flex-col items-center gap-2"
                  >
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className={cn(
                          "w-full rounded-t-md transition-all",
                          item.month === month && item.year === year
                            ? "bg-eggplant"
                            : "bg-royal/70",
                        )}
                        style={{ height: `${height}%` }}
                        title={`${formatMonthYear(item.month, item.year)}: ${peso(item.total)}`}
                      />
                    </div>
                    <span className="text-[12px] font-medium text-muted">{item.label}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-4 rounded-lg bg-pale px-4 py-3">
              <p className="text-[13px] text-muted">Received this month</p>
              <p className="text-xl font-bold text-navy">{peso(collectedThisMonth)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Rent due soon</CardTitle>
              <p className="mt-1 text-sm text-muted">
                Unpaid rent with a due date from today onward.
              </p>
            </div>
            <CalendarClock className="hidden h-5 w-5 shrink-0 text-muted sm:block" aria-hidden="true" />
          </CardHeader>
          <CardContent className="space-y-3">
            {dueSoon.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="Nothing due right now"
                description="Every upcoming rent for this month has already been recorded as paid."
                compact
              />
            ) : (
              dueSoon.map((view) => {
                const hint = dueHint(view.period.due_date);
                return (
                  <div
                    key={view.period.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy">{view.tenant.full_name}</p>
                      <p className="text-[13px] text-muted">
                        Room {view.room.room_number} · {peso(view.period.amount_due, { whole: true })}{" "}
                        due {formatDateShort(view.period.due_date)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "text-[13px] font-medium",
                          hint.tone === "error"
                            ? "text-error"
                            : hint.tone === "warning"
                              ? "text-warning-dark"
                              : "text-muted",
                        )}
                      >
                        {hint.text}
                      </span>
                      <Button size="sm" variant="secondary" asChild>
                        <Link to="/payments">Record</Link>
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
            {overdue.length > 0 ? (
              <p className="rounded-lg bg-error/5 px-4 py-3 text-[13px] font-medium text-error">
                {overdue.length} rental {overdue.length === 1 ? "period is" : "periods are"} past the
                due date.{" "}
                <Link to="/payments" className="underline underline-offset-2">
                  Review payments
                </Link>
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Tenants with unpaid balances</CardTitle>
              <p className="mt-1 text-sm text-muted">Highest balance first, across all months.</p>
            </div>
            <Receipt className="hidden h-5 w-5 shrink-0 text-muted sm:block" aria-hidden="true" />
          </CardHeader>
          <CardContent className="space-y-3">
            {balancesByTenant.length === 0 ? (
              <EmptyState
                icon={CheckCircle2}
                title="All tenants are settled"
                description="No active tenant has an unpaid balance. Well done!"
                compact
              />
            ) : (
              balancesByTenant.map(({ view, balance, months, oldestDue }) => (
                <div
                  key={view.tenant.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-navy">{view.tenant.full_name}</p>
                    <p className="text-[13px] text-muted">
                      Room {view.room.room_number} · {months.size} unpaid{" "}
                      {months.size === 1 ? "month" : "months"} · oldest {formatDateShort(oldestDue)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-error">
                      {peso(balance, { whole: true })}
                    </span>
                    <Button size="sm" variant="ghost" asChild>
                      <Link to={`/tenants/${view.tenant.id}`}>
                        Open
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Recent payments</CardTitle>
            <p className="mt-1 text-sm text-muted">The latest transactions you recorded.</p>
          </div>
          <Button variant="secondary" size="sm" asChild>
            <Link to="/payments">View all payments</Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {recentPayments.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No payments recorded yet"
              description="Once you record rent payments, the newest ones will appear here."
              compact
            />
          ) : (
            <>
              <ul className="divide-y divide-line md:hidden">
                {recentPayments.map((payment) => {
                  const view = viewByPeriod.get(payment.rental_period_id);
                  return (
                    <li
                      key={payment.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-navy">
                          {view?.tenant.full_name ?? "—"}
                        </p>
                        <p className="text-[13px] text-muted">
                          {formatDate(payment.payment_date)}
                          {view ? ` · Room ${view.room.room_number}` : ""} ·{" "}
                          {PAYMENT_METHOD_LABELS[payment.payment_method]}
                        </p>
                      </div>
                      <span className="whitespace-nowrap font-semibold text-navy">
                        {peso(payment.amount_paid)}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[640px] text-left text-[15px]">
                <thead>
                  <tr className="bg-pale/60 text-[13px] uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Tenant</th>
                    <th className="px-5 py-3 font-semibold">Room</th>
                    <th className="px-5 py-3 font-semibold">Method</th>
                    <th className="px-5 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.map((payment) => {
                    const view = viewByPeriod.get(payment.rental_period_id);
                    return (
                      <tr key={payment.id} className="border-t border-line">
                        <td className="px-5 py-3.5 text-muted">
                          {formatDate(payment.payment_date)}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-navy">
                          {view?.tenant.full_name ?? "—"}
                        </td>
                        <td className="px-5 py-3.5 text-muted">
                          {view ? `Room ${view.room.room_number}` : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-muted">
                          {PAYMENT_METHOD_LABELS[payment.payment_method]}
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-navy">
                          {peso(payment.amount_paid)}
                        </td>
                      </tr>
                    );
                  })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
