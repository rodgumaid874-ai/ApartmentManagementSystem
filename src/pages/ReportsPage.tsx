import { useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, Printer } from "lucide-react";
import { useData } from "@/data/DataProvider";
import { useAuth } from "@/data/AuthProvider";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaymentStatusBadge } from "@/components/shared/StatusBadges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { TableWrapper, Td, Th, Tr } from "@/components/ui/table";
import { monthSummary, occupancy, paymentsInMonth, periodsForMonth } from "@/lib/selectors";
import { formatDate, formatMonthYear, MONTHS, peso } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/status";

export function ReportsPage() {
  const { data } = useData();
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const years = useMemo(() => {
    const yearSet = new Set<number>(data.periods.map((period) => period.period_year));
    yearSet.add(new Date().getFullYear());
    return [...yearSet].sort((a, b) => b - a);
  }, [data.periods]);

  const summary = monthSummary(data, year, month);
  const views = periodsForMonth(data, year, month);
  const received = paymentsInMonth(data, year, month);
  const occ = occupancy(data);

  const paidViews = views.filter((view) => view.status === "paid");
  const balanceViews = views.filter((view) => view.balance > 0);
  const generatedOn = new Date().toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div>
      <div className="print-hide">
        <PageHeader
          title="Reports"
          description="Monthly income, who has paid, who still owes, and the full payment record."
          actions={
            <>
              <div className="w-40">
                <Select
                  value={month}
                  onChange={(event) => setMonth(Number(event.target.value))}
                  aria-label="Report month"
                >
                  {MONTHS.map((name, index) => (
                    <option key={name} value={index + 1}>
                      {name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="w-28">
                <Select
                  value={year}
                  onChange={(event) => setYear(Number(event.target.value))}
                  aria-label="Report year"
                >
                  {years.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </Select>
              </div>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print report
              </Button>
            </>
          }
        />
      </div>

      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-wide text-royal">
              Tahanan Rentals · Apartment Management
            </p>
            <h2 className="mt-1 text-2xl font-bold text-navy">
              Monthly Rental Report — {formatMonthYear(month, year)}
            </h2>
            <p className="mt-1 text-[13px] text-muted">
              Generated on {generatedOn}
              {user?.full_name ? ` by ${user.full_name}` : ""}
            </p>
          </div>
        </div>

        {views.length === 0 ? (
          <EmptyState
            icon={CircleAlert}
            title={`No rental records for ${formatMonthYear(month, year)}`}
            description="This month has no rent records yet. Choose another month, or assign tenants to rooms to start creating rent records."
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: "Rent charged", value: peso(summary.charged), note: `${summary.periodCount} rental periods` },
                {
                  label: "Collected for this month",
                  value: peso(summary.collectedForMonth),
                  note: `${summary.paidCount} fully paid`,
                },
                {
                  label: "Outstanding balance",
                  value: peso(summary.outstanding),
                  note: `${balanceViews.length} with a balance`,
                },
                {
                  label: "Payments received",
                  value: peso(summary.receivedInMonth),
                  note: `${received.length} transactions dated this month`,
                },
              ].map((card) => (
                <Card key={card.label} className="print-plain p-4">
                  <p className="text-sm font-medium text-muted">{card.label}</p>
                  <p className="mt-1 text-2xl font-bold text-navy">{card.value}</p>
                  <p className="mt-1 text-[13px] text-muted">{card.note}</p>
                </Card>
              ))}
            </div>

            <Card className="print-plain">
              <CardHeader>
                <div>
                  <CardTitle>Rent roll for {formatMonthYear(month, year)}</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    Every tenant with a rent record for this month, and what was received.
                  </p>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <TableWrapper className="print:overflow-visible">
                  <thead>
                    <tr>
                      <Th>Room</Th>
                      <Th>Tenant</Th>
                      <Th className="text-right">Rent due</Th>
                      <Th className="text-right">Paid</Th>
                      <Th className="text-right">Balance</Th>
                      <Th>Due date</Th>
                      <Th>Status</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {views.map((view) => (
                      <Tr key={view.period.id}>
                        <Td className="font-medium">{view.room.room_number}</Td>
                        <Td>{view.tenant.full_name}</Td>
                        <Td className="text-right">{peso(view.period.amount_due)}</Td>
                        <Td className="text-right text-success">{peso(view.paid)}</Td>
                        <Td className={view.balance > 0 ? "text-right font-semibold text-error" : "text-right"}>
                          {peso(view.balance)}
                        </Td>
                        <Td className="whitespace-nowrap text-muted">
                          {formatDate(view.period.due_date)}
                        </Td>
                        <Td>
                          <PaymentStatusBadge status={view.status} />
                        </Td>
                      </Tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-pale/70 font-semibold text-navy">
                      <Td colSpan={2}>Totals</Td>
                      <Td className="text-right">{peso(summary.charged)}</Td>
                      <Td className="text-right">{peso(summary.collectedForMonth)}</Td>
                      <Td className="text-right">{peso(summary.outstanding)}</Td>
                      <Td colSpan={2} />
                    </tr>
                  </tfoot>
                </TableWrapper>
              </CardContent>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card className="print-plain self-start">
                <CardHeader>
                  <div>
                    <CardTitle>Paid tenants</CardTitle>
                    <p className="mt-1 text-sm text-muted">
                      {paidViews.length} of {views.length} fully settled for this month.
                    </p>
                  </div>
                  <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
                </CardHeader>
                <CardContent className="space-y-2">
                  {paidViews.length === 0 ? (
                    <EmptyState
                      icon={CircleAlert}
                      title="No fully paid tenants yet"
                      description="Payments recorded for this month will appear here."
                      compact
                    />
                  ) : (
                    paidViews.map((view) => (
                      <div
                        key={view.period.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-navy">{view.tenant.full_name}</p>
                          <p className="text-[13px] text-muted">Room {view.room.room_number}</p>
                        </div>
                        <span className="font-semibold text-success">{peso(view.paid)}</span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card className="print-plain self-start">
                <CardHeader>
                  <div>
                    <CardTitle>Unpaid and partial</CardTitle>
                    <p className="mt-1 text-sm text-muted">
                      {balanceViews.length} tenants still have a balance this month.
                    </p>
                  </div>
                  <CircleAlert className="h-5 w-5 text-error" aria-hidden="true" />
                </CardHeader>
                <CardContent className="space-y-2">
                  {balanceViews.length === 0 ? (
                    <EmptyState
                      icon={CheckCircle2}
                      title="Everyone has paid"
                      description="No tenant has an outstanding balance for this month."
                      compact
                    />
                  ) : (
                    balanceViews.map((view) => (
                      <div
                        key={view.period.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-line px-4 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-navy">{view.tenant.full_name}</p>
                          <p className="text-[13px] text-muted">
                            Room {view.room.room_number} · {view.status === "overdue" ? "overdue" : "due"}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-error">{peso(view.balance)}</span>
                          <PaymentStatusBadge status={view.status} />
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="print-plain">
              <CardHeader>
                <div>
                  <CardTitle>Room occupancy summary</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    Current occupancy across all {occ.total} rooms.
                  </p>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-4">
                  {[
                    { label: "Total rooms", value: occ.total },
                    { label: "Occupied", value: occ.occupied },
                    { label: "Available", value: occ.available },
                    { label: "Under maintenance", value: occ.maintenance },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-line p-4">
                      <p className="text-[13px] font-medium text-muted">{item.label}</p>
                      <p className="mt-1 text-2xl font-bold text-navy">{item.value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[13px] text-muted">
                  Occupancy rate: <span className="font-semibold text-navy">{occ.rate}%</span> of
                  rooms have an active tenant.
                </p>
              </CardContent>
            </Card>

            <Card className="print-plain">
              <CardHeader>
                <div>
                  <CardTitle>Payment records — {formatMonthYear(month, year)}</CardTitle>
                  <p className="mt-1 text-sm text-muted">
                    Transactions dated in this month, newest first.
                  </p>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {received.length === 0 ? (
                  <EmptyState
                    icon={CircleAlert}
                    title="No payments received this month"
                    description="Transactions you record with a date in this month will be listed here."
                    compact
                  />
                ) : (
                  <TableWrapper>
                    <thead>
                      <tr>
                        <Th>Date</Th>
                        <Th>Tenant</Th>
                        <Th>Room</Th>
                        <Th>Method</Th>
                        <Th>Reference</Th>
                        <Th>Recorded by</Th>
                        <Th className="text-right">Amount</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {received.map((payment) => {
                        const view = views.find(
                          (candidate) => candidate.period.id === payment.rental_period_id,
                        );
                        return (
                          <Tr key={payment.id}>
                            <Td className="whitespace-nowrap text-muted">
                              {formatDate(payment.payment_date)}
                            </Td>
                            <Td>{view?.tenant.full_name ?? "—"}</Td>
                            <Td className="text-muted">
                              {view ? `Room ${view.room.room_number}` : "—"}
                            </Td>
                            <Td className="text-muted">
                              {PAYMENT_METHOD_LABELS[payment.payment_method]}
                            </Td>
                            <Td className="text-muted">{payment.reference_number ?? "—"}</Td>
                            <Td className="text-muted">{payment.recorded_by ?? "—"}</Td>
                            <Td className="text-right font-semibold">{peso(payment.amount_paid)}</Td>
                          </Tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-pale/70 font-semibold">
                        <Td colSpan={6}>Total received</Td>
                        <Td className="text-right">{peso(summary.receivedInMonth)}</Td>
                      </tr>
                    </tfoot>
                  </TableWrapper>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-wrap justify-between gap-6 border-t border-line pt-6 text-sm text-muted">
              <p>
                Prepared by:{" "}
                <span className="font-medium text-navy">{user?.full_name ?? "Administrator"}</span>
              </p>
              <p>
                Report period:{" "}
                <span className="font-medium text-navy">{formatMonthYear(month, year)}</span>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
