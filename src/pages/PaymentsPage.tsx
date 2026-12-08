import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  CircleAlert,
  CircleCheck,
  Clock,
  Receipt,
  SearchX,
  Wallet,
} from "lucide-react";
import { useData } from "@/data/DataProvider";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaymentStatusBadge } from "@/components/shared/StatusBadges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { TableWrapper, Td, Th, Tr } from "@/components/ui/table";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { RecordPaymentModal } from "@/features/payments/RecordPaymentModal";
import {
  buildPeriodViews,
  monthSummary,
  paymentsInMonth,
  periodsForMonth,
  type PeriodView,
} from "@/lib/selectors";
import { formatDate, formatDateShort, formatMonthYear, MONTHS, peso } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_META } from "@/lib/status";
import type { PaymentStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PaymentsPage() {
  const { data } = useData();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [tab, setTab] = useState("month");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | PaymentStatus>("all");
  const [methodFilter, setMethodFilter] = useState("all");
  const [paymentView, setPaymentView] = useState<PeriodView | null>(null);

  const summary = monthSummary(data, year, month);
  const monthViews = periodsForMonth(data, year, month);

  const years = useMemo(() => {
    const yearSet = new Set<number>(data.periods.map((period) => period.period_year));
    yearSet.add(new Date().getFullYear());
    return [...yearSet].sort((a, b) => b - a);
  }, [data.periods]);

  const filteredViews = useMemo(() => {
    const query = search.trim().toLowerCase();
    return monthViews.filter((view) => {
      if (statusFilter !== "all" && view.status !== statusFilter) return false;
      if (!query) return true;
      return (
        view.tenant.full_name.toLowerCase().includes(query) ||
        view.room.room_number.toLowerCase().includes(query)
      );
    });
  }, [monthViews, search, statusFilter]);

  const viewByPeriod = useMemo(
    () => new Map(buildPeriodViews(data).map((view) => [view.period.id, view])),
    [data],
  );

  const allPayments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...data.payments]
      .sort(
        (a, b) =>
          b.payment_date.localeCompare(a.payment_date) || b.created_at.localeCompare(a.created_at),
      )
      .filter((payment) => {
        if (methodFilter !== "all" && payment.payment_method !== methodFilter) return false;
        if (!query) return true;
        const view = viewByPeriod.get(payment.rental_period_id);
        if (!view) return false;
        return (
          view.tenant.full_name.toLowerCase().includes(query) ||
          view.room.room_number.toLowerCase().includes(query) ||
          (payment.reference_number ?? "").toLowerCase().includes(query)
        );
      });
  }, [data.payments, methodFilter, search, viewByPeriod]);

  const monthReceivedCount = paymentsInMonth(data, year, month).length;
  const displayedPayments = allPayments.slice(0, 80);

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Record rent, track partial payments, and see who still has a balance."
        actions={
          <Button variant="secondary" asChild>
            <Link to="/reports">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              Monthly reports
            </Link>
          </Button>
        }
      />

      <Card className="mb-5">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
          <div className="sm:w-52">
            <label
              htmlFor="payments-month"
              className="mb-1.5 block text-[13px] font-medium text-muted"
            >
              Month
            </label>
            <Select
              id="payments-month"
              value={month}
              onChange={(event) => setMonth(Number(event.target.value))}
            >
              {MONTHS.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
          <div className="sm:w-36">
            <label
              htmlFor="payments-year"
              className="mb-1.5 block text-[13px] font-medium text-muted"
            >
              Year
            </label>
            <Select
              id="payments-year"
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
            >
              {years.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </div>
          <p className="flex-1 text-[15px] text-muted sm:pb-2.5 sm:text-right">
            Viewing <span className="font-semibold text-navy">{formatMonthYear(month, year)}</span>
          </p>
        </CardContent>
      </Card>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm font-medium text-muted">Rent due this month</p>
          <p className="mt-1 text-2xl font-bold text-navy">{peso(summary.charged)}</p>
          <p className="mt-1 text-[13px] text-muted">{summary.periodCount} rental periods</p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-medium text-muted">Collected for this month</p>
          <p className="mt-1 text-2xl font-bold text-success">{peso(summary.collectedForMonth)}</p>
          <p className="mt-1 text-[13px] text-muted">
            {summary.paidCount} fully paid · {summary.partialCount} partial
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-medium text-muted">Outstanding</p>
          <p className="mt-1 text-2xl font-bold text-error">{peso(summary.outstanding)}</p>
          <p className="mt-1 text-[13px] text-muted">
            {summary.overdueCount} overdue · {summary.unpaidCount} not yet paid
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm font-medium text-muted">Payments received in this month</p>
          <p className="mt-1 text-2xl font-bold text-navy">{peso(summary.receivedInMonth)}</p>
          <p className="mt-1 text-[13px] text-muted">
            {monthReceivedCount} {monthReceivedCount === 1 ? "transaction" : "transactions"}
          </p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value);
          setSearch("");
        }}
        tabs={[
          {
            value: "month",
            label: (
              <>
                <span className="sm:hidden">This month</span>
                <span className="hidden sm:inline">{formatMonthYear(month, year)} rent</span>
              </>
            ),
            count: monthViews.length,
          },
          { value: "transactions", label: "All transactions", count: data.payments.length },
        ]}
        className="space-y-5"
      >
        <TabsContent value="month" className="space-y-5 focus:outline-none">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Rent for {formatMonthYear(month, year)}</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  Record full or partial payments. The status updates automatically.
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search tenant or room"
                  className="flex-1"
                />
                <div className="sm:w-52">
                  <Select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value as "all" | PaymentStatus)
                    }
                    aria-label="Filter by payment status"
                  >
                    <option value="all">All statuses</option>
                    <option value="paid">Paid</option>
                    <option value="partial">Partially Paid</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="overdue">Overdue</option>
                  </Select>
                </div>
              </div>

              {monthViews.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  title={`No rent records for ${formatMonthYear(month, year)}`}
                  description="Rent records are created automatically for every active tenant. Choose a month when tenants were staying with you."
                  compact
                />
              ) : filteredViews.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="No matching tenants"
                  description="Try a different name or clear the status filter."
                  compact
                />
              ) : (
                <>
                  {/* Phone layout: one card per rental period. */}
                  <ul className="divide-y divide-line md:hidden">
                    {filteredViews.map((view) => (
                      <li key={view.period.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-navy">
                              {view.tenant.full_name}
                            </p>
                            <p className="text-[13px] text-muted">
                              Room {view.room.room_number} · due{" "}
                              {formatDateShort(view.period.due_date)}
                            </p>
                          </div>
                          <PaymentStatusBadge status={view.status} />
                        </div>

                        <dl className="mt-3 grid grid-cols-3 gap-2 text-[13px]">
                          <div>
                            <dt className="text-muted">Rent</dt>
                            <dd className="font-medium text-navy">{peso(view.period.amount_due)}</dd>
                          </div>
                          <div>
                            <dt className="text-muted">Paid</dt>
                            <dd className="font-medium text-success">{peso(view.paid)}</dd>
                          </div>
                          <div>
                            <dt className="text-muted">Balance</dt>
                            <dd
                              className={cn(
                                "font-medium",
                                view.balance > 0 ? "text-error" : "text-muted",
                              )}
                            >
                              {peso(view.balance)}
                            </dd>
                          </div>
                        </dl>

                        {view.balance > 0 ? (
                          <Button
                            size="sm"
                            className="mt-3 w-full"
                            onClick={() => setPaymentView(view)}
                          >
                            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                            Record payment
                          </Button>
                        ) : (
                          <p className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-success">
                            <CircleCheck className="h-4 w-4" aria-hidden="true" />
                            Fully paid
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>

                  <div className="hidden md:block">
                    <TableWrapper>
                      <thead>
                        <tr>
                          <Th>Tenant</Th>
                          <Th>Due date</Th>
                          <Th className="text-right">Amount due</Th>
                          <Th className="text-right">Paid</Th>
                          <Th className="text-right">Balance</Th>
                          <Th>Status</Th>
                          <Th className="text-right">Action</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredViews.map((view) => (
                          <Tr key={view.period.id}>
                            <Td>
                              <p className="font-semibold text-navy">{view.tenant.full_name}</p>
                              <p className="text-[13px] text-muted">
                                Room {view.room.room_number} ·{" "}
                                {peso(view.period.amount_due)} monthly
                              </p>
                            </Td>
                            <Td className="whitespace-nowrap text-muted">
                              {formatDateShort(view.period.due_date)}
                            </Td>
                            <Td className="text-right">{peso(view.period.amount_due)}</Td>
                            <Td className="text-right text-success">{peso(view.paid)}</Td>
                            <Td
                              className={cn(
                                "text-right font-semibold",
                                view.balance > 0 ? "text-error" : "text-muted",
                              )}
                            >
                              {peso(view.balance)}
                            </Td>
                            <Td>
                              <PaymentStatusBadge status={view.status} />
                            </Td>
                            <Td className="text-right">
                              {view.balance > 0 ? (
                                <Button
                                  size="sm"
                                  className="whitespace-nowrap"
                                  onClick={() => setPaymentView(view)}
                                >
                                  <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                                  Record payment
                                </Button>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-success">
                                  <CircleCheck className="h-4 w-4" aria-hidden="true" />
                                  Settled
                                </span>
                              )}
                            </Td>
                          </Tr>
                        ))}
                      </tbody>
                    </TableWrapper>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>How payment statuses work</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  Statuses are calculated from the rent due, the payments recorded and the due date.
                </p>
              </div>
              <Clock className="hidden h-5 w-5 text-muted sm:block" aria-hidden="true" />
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {(["paid", "partial", "unpaid", "overdue"] as const).map((status) => (
                <div key={status} className="rounded-lg border border-line p-3">
                  <PaymentStatusBadge status={status} />
                  <p className="mt-2 text-[13px] text-muted">
                    {PAYMENT_STATUS_META[status].helper}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-5 focus:outline-none">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>All payment transactions</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  Every payment you recorded, newest first. Nothing is ever overwritten.
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row">
                <SearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder="Search tenant, room or reference number"
                  className="flex-1"
                />
                <div className="sm:w-52">
                  <Select
                    value={methodFilter}
                    onChange={(event) => setMethodFilter(event.target.value)}
                    aria-label="Filter by payment method"
                  >
                    <option value="all">All payment methods</option>
                    <option value="cash">Cash</option>
                    <option value="gcash">GCash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="other">Other</option>
                  </Select>
                </div>
              </div>

              {allPayments.length === 0 ? (
                <EmptyState
                  icon={data.payments.length === 0 ? Wallet : SearchX}
                  title={
                    data.payments.length === 0 ? "No payments recorded yet" : "No matching payments"
                  }
                  description={
                    data.payments.length === 0
                      ? "When you record rent, every transaction appears here with its receipt details."
                      : "Try a different search term or payment method."
                  }
                  compact
                />
              ) : (
                <>
                  <ul className="divide-y divide-line md:hidden">
                    {displayedPayments.map((payment) => {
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
                            {payment.reference_number ? (
                              <p className="text-[13px] text-muted">
                                Ref {payment.reference_number}
                              </p>
                            ) : null}
                          </div>
                          <span className="whitespace-nowrap font-semibold text-navy">
                            {peso(payment.amount_paid)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="hidden md:block">
                    <TableWrapper>
                      <thead>
                        <tr>
                          <Th>Date</Th>
                          <Th>Tenant</Th>
                          <Th>Room</Th>
                          <Th>Rent month</Th>
                          <Th>Method</Th>
                          <Th>Reference</Th>
                          <Th className="text-right">Amount</Th>
                        </tr>
                      </thead>
                      <tbody>
                        {displayedPayments.map((payment) => {
                          const view = viewByPeriod.get(payment.rental_period_id);
                          return (
                            <Tr key={payment.id}>
                              <Td className="whitespace-nowrap text-muted">
                                {formatDate(payment.payment_date)}
                              </Td>
                              <Td className="font-medium">{view?.tenant.full_name ?? "—"}</Td>
                              <Td className="text-muted">
                                {view ? `Room ${view.room.room_number}` : "—"}
                              </Td>
                              <Td className="text-muted">
                                {view
                                  ? formatMonthYear(
                                      view.period.period_month,
                                      view.period.period_year,
                                    )
                                  : "—"}
                              </Td>
                              <Td className="text-muted">
                                {PAYMENT_METHOD_LABELS[payment.payment_method]}
                              </Td>
                              <Td className="text-muted">{payment.reference_number ?? "—"}</Td>
                              <Td className="text-right font-semibold">
                                {peso(payment.amount_paid)}
                              </Td>
                            </Tr>
                          );
                        })}
                      </tbody>
                    </TableWrapper>
                  </div>

                  {allPayments.length > displayedPayments.length ? (
                    <p className="flex items-center gap-2 px-4 py-3 text-[13px] text-muted">
                      <CircleAlert className="h-4 w-4" aria-hidden="true" />
                      Showing the latest {displayedPayments.length} of {allPayments.length} payments.
                      Use search or the monthly report to find older records.
                    </p>
                  ) : null}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <RecordPaymentModal
        open={Boolean(paymentView)}
        onOpenChange={(open) => {
          if (!open) setPaymentView(null);
        }}
        view={paymentView}
      />
    </div>
  );
}
