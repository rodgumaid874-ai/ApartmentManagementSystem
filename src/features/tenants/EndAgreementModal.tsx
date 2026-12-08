import { useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useData } from "@/data/DataProvider";
import { useToast } from "@/components/ui/toast";
import { formatDate, todayISO } from "@/lib/format";
import { balanceOf } from "@/lib/status";
import type { RentalContract } from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contract: RentalContract | null;
  tenantName: string;
}

export function EndAgreementModal({ open, onOpenChange, contract, tenantName }: Props) {
  const { data, endContract } = useData();
  const { toast } = useToast();
  const [endDate, setEndDate] = useState(todayISO());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEndDate(todayISO());
    setError(null);
  }, [open]);

  if (!contract) return null;

  const currentContract = contract;
  const room = data.rooms.find((candidate) => candidate.id === currentContract.room_id);
  const outstanding = data.periods
    .filter((period) => period.rental_contract_id === currentContract.id)
    .reduce((total, period) => total + balanceOf(period, data.payments), 0);

  async function handleEnd() {
    setError(null);
    if (!endDate) {
      setError("Please choose the last day of the rental.");
      return;
    }
    setSaving(true);
    try {
      await endContract(currentContract.id, endDate);
      toast({
        title: "Rental agreement ended",
        description: `${tenantName} is now a former tenant. Payment history has been kept, and Room ${
          room?.room_number ?? ""
        } is available.`,
      });
      onOpenChange(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not end the agreement.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="End this rental agreement?"
      description={`Room ${room?.room_number ?? ""} · started ${formatDate(contract.start_date)}`}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Keep agreement
          </Button>
          <Button variant="danger" onClick={handleEnd} disabled={saving}>
            {saving ? "Ending…" : "End agreement"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-error/25 bg-error/5 px-3.5 py-3 text-sm text-error"
          >
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </div>
        ) : null}

        <Field label="Last day of rental" htmlFor="end-date" required>
          <Input
            id="end-date"
            type="date"
            value={endDate}
            min={currentContract.start_date}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </Field>

        <div className="rounded-lg bg-pale px-4 py-3 text-[13px] leading-relaxed text-muted">
          <p>
            <span className="font-semibold text-navy">The room becomes available</span> after this
            date, ready for a new tenant.
          </p>
          <p className="mt-1.5">
            All payment records and this agreement stay in the history. Nothing is deleted.
          </p>
          {outstanding > 0 ? (
            <p className="mt-1.5 font-medium text-error">
              Note: {tenantName} still has an unpaid balance on this agreement. Ending the rental
              does not clear it.
            </p>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
