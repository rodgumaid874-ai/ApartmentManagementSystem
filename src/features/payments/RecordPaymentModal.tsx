import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert, Receipt, Wallet } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { PaymentStatusBadge } from "@/components/shared/StatusBadges";
import { useData } from "@/data/DataProvider";
import { useAuth } from "@/data/AuthProvider";
import { useToast } from "@/components/ui/toast";
import { formatDate, formatMonthYear, ordinal, peso, todayISO } from "@/lib/format";
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_META } from "@/lib/status";
import type { PeriodView } from "@/lib/selectors";
import type { PaymentMethod } from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  view: PeriodView | null;
}

export function RecordPaymentModal({ open, onOpenChange, view }: Props) {
  const { recordPayment } = useData();
  const { user } = useAuth();
  const { toast } = useToast();

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(todayISO());
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setAmount(view ? String(view.balance) : "");
    setPaymentDate(todayISO());
    setMethod("cash");
    setReference("");
    setNotes("");
    setError(null);
  }, [open, view]);

  if (!view) return null;

  const balance = view.balance;
  const fullyPaid = balance <= 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!view) return;
    setError(null);

    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError("Please enter the amount that was paid, for example 1500.");
      return;
    }
    if (value > balance + 0.01) {
      setError(
        `That is more than the remaining balance of ${peso(balance)}. Enter a smaller amount, or record the extra as a separate period.`,
      );
      return;
    }
    if (!paymentDate) {
      setError("Please choose the payment date.");
      return;
    }
    if (paymentDate > todayISO()) {
      setError("The payment date cannot be in the future.");
      return;
    }
    if ((method === "gcash" || method === "bank_transfer") && !reference.trim()) {
      setError("Please add the reference number for this payment.");
      return;
    }

    setSaving(true);
    try {
      await recordPayment(
        {
          rental_period_id: view.period.id,
          amount_paid: Math.round(value * 100) / 100,
          payment_date: paymentDate,
          payment_method: method,
          reference_number: reference.trim() || null,
          notes: notes.trim() || null,
        },
        user?.full_name ?? null,
      );

      const remaining = Math.max(0, Math.round((balance - value) * 100) / 100);
      toast({
        title: remaining === 0 ? "Rent fully paid" : "Payment recorded",
        description:
          remaining === 0
            ? `${view.tenant.full_name} is now fully paid for ${formatMonthYear(
                view.period.period_month,
                view.period.period_year,
              )}.`
            : `${peso(value)} recorded. Remaining balance for ${formatMonthYear(
                view.period.period_month,
                view.period.period_year,
              )} is ${peso(remaining)}.`,
      });
      onOpenChange(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not record the payment.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Record a rent payment"
      description={`${view.tenant.full_name} · Room ${view.room.room_number} · ${formatMonthYear(
        view.period.period_month,
        view.period.period_year,
      )}`}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="payment-form" disabled={saving || fullyPaid}>
            <Receipt className="h-4 w-4" aria-hidden="true" />
            {saving ? "Saving…" : "Record payment"}
          </Button>
        </>
      }
    >
      <form id="payment-form" onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-error/25 bg-error/5 px-3.5 py-3 text-sm text-error"
          >
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </div>
        ) : null}

        <div className="rounded-lg border border-line bg-pale/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <PaymentStatusBadge status={view.status} />
            <span className="text-[13px] text-muted">
              Due {formatDate(view.period.due_date)} · {ordinal(view.contract.due_day)} of the month
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div>
              <dt className="text-[12px] uppercase tracking-wide text-muted">Amount due</dt>
              <dd className="mt-0.5 font-semibold text-navy">{peso(view.period.amount_due)}</dd>
            </div>
            <div>
              <dt className="text-[12px] uppercase tracking-wide text-muted">Already paid</dt>
              <dd className="mt-0.5 font-semibold text-success">{peso(view.paid)}</dd>
            </div>
            <div>
              <dt className="text-[12px] uppercase tracking-wide text-muted">Balance</dt>
              <dd className="mt-0.5 font-semibold text-error">{peso(balance)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-center text-[12px] text-muted">
            {PAYMENT_STATUS_META[view.status].helper}
          </p>
        </div>

        {fullyPaid ? (
          <p className="rounded-lg border border-success/25 bg-success/5 px-4 py-3 text-[15px] font-medium text-success">
            This rental month is already fully paid. Nothing more needs to be recorded.
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Amount paid (₱)"
                htmlFor="payment-amount"
                required
                hint="Partial payments are allowed."
              >
                <Input
                  id="payment-amount"
                  type="number"
                  min={0}
                  step="0.01"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  autoFocus
                />
              </Field>
              <Field label="Payment date" htmlFor="payment-date" required>
                <Input
                  id="payment-date"
                  type="date"
                  value={paymentDate}
                  max={todayISO()}
                  onChange={(event) => setPaymentDate(event.target.value)}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Payment method" htmlFor="payment-method" required>
                <Select
                  id="payment-method"
                  value={method}
                  onChange={(event) => setMethod(event.target.value as PaymentMethod)}
                >
                  {Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Reference number"
                htmlFor="payment-reference"
                hint={
                  method === "cash"
                    ? "Optional for cash payments."
                    : "Required for GCash and bank transfers."
                }
              >
                <Input
                  id="payment-reference"
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                  placeholder={
                    method === "gcash"
                      ? "GC-483920"
                      : method === "bank_transfer"
                        ? "BPI-77120"
                        : "Optional"
                  }
                />
              </Field>
            </div>

            <Field label="Notes" htmlFor="payment-notes">
              <Textarea
                id="payment-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="For example: partial payment, balance promised on the 20th."
              />
            </Field>

            <div className="flex flex-wrap gap-2">
              {[balance, Math.round(balance / 2), 1000].map((preset, index) =>
                preset > 0 && preset <= balance ? (
                  <Button
                    key={`${preset}-${index}`}
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setAmount(String(preset))}
                  >
                    <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                    {index === 0 ? "Full balance" : peso(preset, { whole: true })}
                  </Button>
                ) : null,
              )}
            </div>

            <p className="text-[13px] leading-relaxed text-muted">
              A new transaction is added to the history. Earlier payments are never overwritten.
            </p>
          </>
        )}
      </form>
    </Modal>
  );
}
