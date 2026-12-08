import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Pencil,
  Receipt,
  UserPlus,
  UserX,
  Users,
  Wallet,
} from "lucide-react";
import { useData } from "@/data/DataProvider";
import { Avatar } from "@/components/shared/Avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { TableWrapper, Td, Th, Tr } from "@/components/ui/table";
import { EmptyState } from "@/components/shared/EmptyState";
import { PaymentStatusBadge, TenantStatusBadge } from "@/components/shared/StatusBadges";
import { TenantFormModal } from "@/features/tenants/TenantFormModal";
import { EndAgreementModal } from "@/features/tenants/EndAgreementModal";
import { AssignTenantModal } from "@/features/rooms/AssignTenantModal";
import { buildTenantSummaries } from "@/lib/selectors";
import { formatDate, formatMonthYear, ordinal, peso } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/lib/status";
import type { RentalContract } from "@/lib/types";
import { cn } from "@/lib/utils";

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-[15px] leading-relaxed text-navy">{value || "—"}</dd>
    </div>
  );
}

export function TenantProfilePage() {
  const { tenantId } = useParams();
  const { data } = useData();
  const [tab, setTab] = useState("overview");
  const [editOpen, setEditOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [ending, setEnding] = useState<RentalContract | null>(null);

  const summaries = useMemo(() => buildTenantSummaries(data), [data]);
  const summary = summaries.find((item) => item.tenant.id === tenantId);

  if (!summary) {
    return (
      <EmptyState
        icon={Users}
        title="Tenant not found"
        description="This tenant may have been removed, or the link is incomplete."
        action={
          <Button asChild>
            <Link to="/tenants">Back to tenants</Link>
          </Button>
        }
      />
    );
  }

  const { tenant, contract, room, active, periods, totalPaid, outstanding, lastPaymentDate } =
    summary;
  const activeContract = active ? contract : undefined;

  const historySorted = [...periods].sort(
    (a, b) =>
      b.period.period_year - a.period.period_year || b.period.period_month - a.period.period_month,
  );

  const agreements = data.contracts
    .filter((candidate) => candidate.tenant_id === tenant.id)
    .sort((a, b) => b.start_date.localeCompare(a.start_date));

  return (
    <div className="space-y-6">
      <Link
        to="/tenants"
        className="inline-flex items-center gap-2 text-sm font-medium text-royal hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to tenants
      </Link>

      <Card>
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <Avatar name={tenant.full_name} className="h-14 w-14 text-lg" tone="eggplant" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-navy">{tenant.full_name}</h1>
                <TenantStatusBadge active={active} />
              </div>
              <p className="mt-1 text-[15px] text-muted">
                {tenant.contact_number}
                {room ? ` · Room ${room.room_number}` : ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit details
            </Button>
            {activeContract ? (
              <Button variant="secondary" onClick={() => setEnding(activeContract)}>
                <UserX className="h-4 w-4" aria-hidden="true" />
                End agreement
              </Button>
            ) : (
              <Button onClick={() => setAssignOpen(true)}>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Assign to a room
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Outstanding balance</p>
          <p className={cn("mt-1 text-2xl font-bold", outstanding > 0 ? "text-error" : "text-success")}>
            {peso(outstanding, { whole: true })}
          </p>
          <p className="mt-1 text-[13px] text-muted">
            {outstanding > 0 ? "Across unpaid rental months" : "All rent is settled"}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Total rent paid</p>
          <p className="mt-1 text-2xl font-bold text-navy">{peso(totalPaid, { whole: true })}</p>
          <p className="mt-1 text-[13px] text-muted">All recorded transactions</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Months on record</p>
          <p className="mt-1 text-2xl font-bold text-navy">{periods.length}</p>
          <p className="mt-1 text-[13px] text-muted">Rental periods with a rent record</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-medium text-muted">Last payment</p>
          <p className="mt-1 text-2xl font-bold text-navy">
            {lastPaymentDate ? formatDate(lastPaymentDate) : "None yet"}
          </p>
          <p className="mt-1 text-[13px] text-muted">Most recent received amount</p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onValueChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "history", label: "Payment history", count: periods.length },
          { value: "agreements", label: "Agreements", count: agreements.length },
        ]}
        className="space-y-5"
      >
        <TabsContent value="overview" className="space-y-5 focus:outline-none">
          <div className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Tenant details</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Detail label="Full name" value={tenant.full_name} />
                  <Detail label="Contact number" value={tenant.contact_number} />
                  <Detail label="Address" value={tenant.address} />
                  <Detail label="Emergency contact" value={tenant.emergency_contact} />
                  <Detail label="Registered on" value={formatDate(tenant.created_at.slice(0, 10))} />
                  <Detail
                    label="Last updated"
                    value={formatDate(tenant.updated_at.slice(0, 10))}
                  />
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Rental agreement</CardTitle>
              </CardHeader>
              <CardContent>
                {activeContract && room ? (
                  <>
                    <dl className="grid gap-4 sm:grid-cols-2">
                      <Detail label="Room" value={`Room ${room.room_number}`} />
                      <Detail
                        label="Monthly rent"
                        value={peso(activeContract.monthly_rent)}
                      />
                      <Detail label="Payment due day" value={ordinal(activeContract.due_day)} />
                      <Detail label="Rental start" value={formatDate(activeContract.start_date)} />
                      <Detail
                        label="Security deposit"
                        value={peso(activeContract.security_deposit)}
                      />
                      <Detail
                        label="Advance payment"
                        value={peso(activeContract.advance_payment)}
                      />
                    </dl>
                    <div className="mt-4 border-t border-line pt-4">
                      <Button variant="secondary" size="sm" asChild>
                        <Link to="/payments">
                          <Wallet className="h-4 w-4" aria-hidden="true" />
                          Go to payments
                        </Link>
                      </Button>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    icon={CalendarDays}
                    title="No active rental agreement"
                    description={
                      contract
                        ? `The last agreement ended on ${formatDate(contract.end_date)}. You can assign this tenant to a room again.`
                        : "This tenant has not been assigned to a room yet."
                    }
                    compact
                    action={
                      <Button size="sm" onClick={() => setAssignOpen(true)}>
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        Assign to a room
                      </Button>
                    }
                  />
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history" className="focus:outline-none">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Rent by month</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  Open a month to see the individual payment transactions.
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {historySorted.length === 0 ? (
                <EmptyState
                  icon={Receipt}
                  title="No rent records yet"
                  description="Rent records are created when a tenant is assigned to a room."
                  compact
                />
              ) : (
                historySorted.map((view) => (
                  <details
                    key={view.period.id}
                    className="group rounded-lg border border-line bg-white print-break-inside-avoid"
                  >
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-4 py-3.5 [&::-webkit-details-marker]:hidden">
                      <div className="min-w-0">
                        <p className="font-semibold text-navy">
                          {formatMonthYear(view.period.period_month, view.period.period_year)}
                        </p>
                        <p className="text-[13px] text-muted">
                          Due {formatDate(view.period.due_date)} · {peso(view.period.amount_due)}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="text-right text-[13px]">
                          <p className="text-muted">
                            Paid <span className="font-semibold text-navy">{peso(view.paid)}</span>
                          </p>
                          <p
                            className={
                              view.balance > 0 ? "font-medium text-error" : "text-muted"
                            }
                          >
                            Balance {peso(view.balance)}
                          </p>
                        </div>
                        <PaymentStatusBadge status={view.status} />
                        <ChevronDown
                          className="h-4 w-4 text-muted transition group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </div>
                    </summary>
                    <div className="border-t border-line px-4 py-3">
                      {view.payments.length === 0 ? (
                        <p className="text-sm text-muted">No payments recorded for this month.</p>
                      ) : (
                        <ul className="space-y-2">
                          {view.payments.map((payment) => (
                            <li
                              key={payment.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-pale/60 px-3 py-2 text-sm"
                            >
                              <span className="text-muted">
                                {formatDate(payment.payment_date)} ·{" "}
                                {PAYMENT_METHOD_LABELS[payment.payment_method]}
                                {payment.reference_number
                                  ? ` · ${payment.reference_number}`
                                  : ""}
                              </span>
                              <span className="font-semibold text-navy">
                                {peso(payment.amount_paid)}
                              </span>
                              {payment.notes ? (
                                <span className="w-full text-[13px] text-muted">{payment.notes}</span>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </details>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="agreements" className="focus:outline-none">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Rental agreements</CardTitle>
                <p className="mt-1 text-sm text-muted">
                  Previous agreements stay here as history, together with their payments.
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {agreements.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="No agreements yet"
                  description="Assign this tenant to a room to create their first rental agreement."
                  compact
                />
              ) : (
                <TableWrapper>
                  <thead>
                    <tr>
                      <Th>Room</Th>
                      <Th>Start</Th>
                      <Th>End</Th>
                      <Th>Monthly rent</Th>
                      <Th>Due day</Th>
                      <Th>Status</Th>
                      <Th className="text-right">Action</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {agreements.map((agreement) => {
                      const agreementRoom = data.rooms.find(
                        (candidate) => candidate.id === agreement.room_id,
                      );
                      return (
                        <Tr key={agreement.id}>
                          <Td className="font-medium">
                            Room {agreementRoom?.room_number ?? "—"}
                          </Td>
                          <Td className="text-muted">{formatDate(agreement.start_date)}</Td>
                          <Td className="text-muted">
                            {agreement.end_date ? formatDate(agreement.end_date) : "Ongoing"}
                          </Td>
                          <Td>{peso(agreement.monthly_rent, { whole: true })}</Td>
                          <Td className="text-muted">{ordinal(agreement.due_day)}</Td>
                          <Td>
                            {agreement.status === "active" ? (
                              <Badge className="border-success/20 bg-success/10 text-success">
                                Active
                              </Badge>
                            ) : (
                              <Badge className="border-line bg-slate-100 text-muted">Ended</Badge>
                            )}
                          </Td>
                          <Td className="text-right">
                            {agreement.status === "active" ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setEnding(agreement)}
                              >
                                End
                              </Button>
                            ) : (
                              <span className="text-[13px] text-muted">Closed</span>
                            )}
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </TableWrapper>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <TenantFormModal open={editOpen} onOpenChange={setEditOpen} tenant={tenant} />
      <AssignTenantModal
        open={assignOpen}
        onOpenChange={setAssignOpen}
        tenant={tenant}
      />
      <EndAgreementModal
        open={Boolean(ending)}
        onOpenChange={(open) => {
          if (!open) setEnding(null);
        }}
        contract={ending}
        tenantName={tenant.full_name}
      />
    </div>
  );
}
