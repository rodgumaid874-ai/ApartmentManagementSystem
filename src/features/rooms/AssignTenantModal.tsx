import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { CircleAlert, UserPlus } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useData } from "@/data/DataProvider";
import { useToast } from "@/components/ui/toast";
import { activeContractForRoom, activeContractForTenant } from "@/lib/status";
import { peso, todayISO } from "@/lib/format";
import type { Room, Tenant } from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room?: Room | null;
  tenant?: Tenant | null;
  onDone?: () => void;
}

export function AssignTenantModal({ open, onOpenChange, room, tenant, onDone }: Props) {
  const { data, assignTenant } = useData();
  const { toast } = useToast();

  const availableRooms = useMemo(
    () =>
      data.rooms
        .filter(
          (candidate) =>
            candidate.status !== "maintenance" &&
            !activeContractForRoom(candidate.id, data.contracts),
        )
        .sort((a, b) => a.room_number.localeCompare(b.room_number)),
    [data],
  );

  const availableTenants = useMemo(
    () =>
      data.tenants
        .filter((candidate) => !activeContractForTenant(candidate.id, data.contracts))
        .sort((a, b) => a.full_name.localeCompare(b.full_name)),
    [data],
  );

  const [roomId, setRoomId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [startDate, setStartDate] = useState(todayISO());
  const [rent, setRent] = useState("");
  const [dueDay, setDueDay] = useState("5");
  const [deposit, setDeposit] = useState("");
  const [advance, setAdvance] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const initialRoom = room?.id ?? availableRooms[0]?.id ?? "";
    setRoomId(initialRoom);
    setTenantId(tenant?.id ?? availableTenants[0]?.id ?? "");
    setStartDate(todayISO());
    setError(null);

    const chosen = data.rooms.find((candidate) => candidate.id === initialRoom);
    const initialRent = chosen?.monthly_rent ?? 0;
    setRent(initialRent ? String(initialRent) : "");
    setDueDay("5");
    setDeposit(initialRent ? String(initialRent) : "");
    setAdvance(initialRent ? String(initialRent) : "");
  }, [open, room?.id, tenant?.id]);

  function handleRoomChange(nextRoomId: string) {
    setRoomId(nextRoomId);
    const chosen = data.rooms.find((candidate) => candidate.id === nextRoomId);
    if (chosen) {
      setRent(String(chosen.monthly_rent));
      setDeposit(String(chosen.monthly_rent));
      setAdvance(String(chosen.monthly_rent));
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!roomId) {
      setError("Please choose a room.");
      return;
    }
    if (!tenantId) {
      setError("Please choose a tenant. Register the tenant first if they are new.");
      return;
    }
    const rentValue = Number(rent);
    if (!Number.isFinite(rentValue) || rentValue <= 0) {
      setError("Please enter a valid monthly rent.");
      return;
    }
    const dueDayValue = Number(dueDay);
    if (!Number.isInteger(dueDayValue) || dueDayValue < 1 || dueDayValue > 31) {
      setError("Payment due day must be a whole number from 1 to 31.");
      return;
    }

    setSaving(true);
    try {
      await assignTenant({
        tenant_id: tenantId,
        room_id: roomId,
        start_date: startDate,
        monthly_rent: rentValue,
        due_day: dueDayValue,
        security_deposit: Number(deposit) || 0,
        advance_payment: Number(advance) || 0,
      });
      const tenantName = data.tenants.find((candidate) => candidate.id === tenantId)?.full_name;
      toast({
        title: "Tenant assigned",
        description: `${tenantName ?? "The tenant"} now occupies Room ${
          data.rooms.find((candidate) => candidate.id === roomId)?.room_number ?? ""
        }. Monthly rent: ${peso(rentValue, { whole: true })}.`,
      });
      onOpenChange(false);
      onDone?.();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not assign the tenant.");
    } finally {
      setSaving(false);
    }
  }

  const canAssign = availableRooms.length > 0 && availableTenants.length > 0;
  const selectedRoom = data.rooms.find((candidate) => candidate.id === roomId);

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Assign a tenant to a room"
      description="This starts a rental agreement and creates the monthly rent records."
      footer={
        canAssign ? (
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" form="assign-form" disabled={saving}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {saving ? "Saving…" : "Assign tenant"}
            </Button>
          </>
        ) : undefined
      }
    >
      {!canAssign ? (
        <div className="space-y-4">
          <p className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-[15px] leading-relaxed text-warning-deeper">
            {availableRooms.length === 0
              ? "There are no free rooms right now. Add a room or end a rental agreement first."
              : "All registered tenants already have a room. Register a new tenant first."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="secondary">
              <Link to="/rooms">Go to rooms</Link>
            </Button>
            <Button asChild>
              <Link to="/tenants">Go to tenants</Link>
            </Button>
          </div>
        </div>
      ) : (
        <form id="assign-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-error/25 bg-error/5 px-3.5 py-3 text-sm text-error"
            >
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          ) : null}

          <Field label="Tenant" htmlFor="assign-tenant" required>
            <Select
              id="assign-tenant"
              value={tenantId}
              onChange={(event) => setTenantId(event.target.value)}
              disabled={Boolean(tenant)}
            >
              {tenant ? (
                <option value={tenant.id}>{tenant.full_name}</option>
              ) : (
                availableTenants.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.full_name} · {candidate.contact_number}
                  </option>
                ))
              )}
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Room" htmlFor="assign-room" required>
              <Select
                id="assign-room"
                value={roomId}
                onChange={(event) => handleRoomChange(event.target.value)}
                disabled={Boolean(room)}
              >
                {availableRooms.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    Room {candidate.room_number} · {peso(candidate.monthly_rent, { whole: true })}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Rental start date" htmlFor="assign-start" required>
              <Input
                id="assign-start"
                type="date"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Monthly rent (₱)" htmlFor="assign-rent" required>
              <Input
                id="assign-rent"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={rent}
                onChange={(event) => setRent(event.target.value)}
              />
            </Field>
            <Field
              label="Payment due day"
              htmlFor="assign-due"
              required
              hint="Day of the month rent is due, e.g. 5."
            >
              <Input
                id="assign-due"
                type="number"
                min={1}
                max={31}
                value={dueDay}
                onChange={(event) => setDueDay(event.target.value)}
              />
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Security deposit (₱)" htmlFor="assign-deposit">
              <Input
                id="assign-deposit"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={deposit}
                onChange={(event) => setDeposit(event.target.value)}
              />
            </Field>
            <Field label="Advance payment (₱)" htmlFor="assign-advance">
              <Input
                id="assign-advance"
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                value={advance}
                onChange={(event) => setAdvance(event.target.value)}
              />
            </Field>
          </div>

          {selectedRoom ? (
            <p className="rounded-lg bg-pale px-4 py-3 text-[13px] leading-relaxed text-muted">
              Room {selectedRoom.room_number} will be marked occupied. Rent records are created from
              the start date up to this month.
            </p>
          ) : null}
        </form>
      )}
    </Modal>
  );
}
