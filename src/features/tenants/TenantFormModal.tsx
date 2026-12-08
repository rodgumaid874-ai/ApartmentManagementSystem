import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { CircleAlert, UserPlus, UserRoundCheck } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useData } from "@/data/DataProvider";
import { useToast } from "@/components/ui/toast";
import { activeContractForRoom } from "@/lib/status";
import { peso, todayISO } from "@/lib/format";
import type { Tenant } from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenant?: Tenant | null;
}

export function TenantFormModal({ open, onOpenChange, tenant }: Props) {
  const { data, saveTenant, assignTenant } = useData();
  const { toast } = useToast();

  const availableRooms = useMemo(
    () =>
      data.rooms
        .filter(
          (room) => room.status !== "maintenance" && !activeContractForRoom(room.id, data.contracts),
        )
        .sort((a, b) => a.room_number.localeCompare(b.room_number)),
    [data],
  );

  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [address, setAddress] = useState("");
  const [emergency, setEmergency] = useState("");

  const [assignNow, setAssignNow] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [startDate, setStartDate] = useState(todayISO());
  const [rent, setRent] = useState("");
  const [dueDay, setDueDay] = useState("5");
  const [deposit, setDeposit] = useState("");
  const [advance, setAdvance] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(tenant?.full_name ?? "");
    setContact(tenant?.contact_number ?? "");
    setAddress(tenant?.address ?? "");
    setEmergency(tenant?.emergency_contact ?? "");
    setAssignNow(false);
    setRoomId(availableRooms[0]?.id ?? "");
    setStartDate(todayISO());
    setDueDay("5");
    setError(null);
    const initialRoom = availableRooms[0];
    setRent(initialRoom ? String(initialRoom.monthly_rent) : "");
    setDeposit(initialRoom ? String(initialRoom.monthly_rent) : "");
    setAdvance(initialRoom ? String(initialRoom.monthly_rent) : "");
  }, [open, tenant?.id]);

  function handleRoomChange(nextRoomId: string) {
    setRoomId(nextRoomId);
    const chosen = data.rooms.find((room) => room.id === nextRoomId);
    if (chosen) {
      setRent(String(chosen.monthly_rent));
      setDeposit(String(chosen.monthly_rent));
      setAdvance(String(chosen.monthly_rent));
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Please enter the tenant's full name.");
      return;
    }
    if (!contact.trim()) {
      setError("Please enter a contact number.");
      return;
    }
    if (!tenant && assignNow && !roomId) {
      setError("Choose a room, or untick “Assign a room now”.");
      return;
    }

    setSaving(true);
    try {
      const savedId = await saveTenant(
        {
          full_name: fullName.trim(),
          contact_number: contact.trim(),
          address: address.trim(),
          emergency_contact: emergency.trim(),
        },
        tenant?.id,
      );

      if (!tenant && assignNow && roomId) {
        await assignTenant({
          tenant_id: savedId,
          room_id: roomId,
          start_date: startDate,
          monthly_rent: Number(rent) || 0,
          due_day: Number(dueDay) || 5,
          security_deposit: Number(deposit) || 0,
          advance_payment: Number(advance) || 0,
        });
      }

      toast({
        title: tenant ? "Tenant details updated" : "Tenant registered",
        description:
          !tenant && assignNow
            ? `${fullName.trim()} was registered and assigned to Room ${
                data.rooms.find((room) => room.id === roomId)?.room_number ?? ""
              }.`
            : `${fullName.trim()} has been saved.`,
      });
      onOpenChange(false);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save the tenant. Please check the details and try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={tenant ? "Edit tenant" : "Register a new tenant"}
      description={
        tenant
          ? "Update the tenant's contact details."
          : "Enter the tenant's details, then optionally assign a room right away."
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="tenant-form" disabled={saving}>
            {tenant ? (
              <UserRoundCheck className="h-4 w-4" aria-hidden="true" />
            ) : (
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            )}
            {saving ? "Saving…" : tenant ? "Save changes" : "Register tenant"}
          </Button>
        </>
      }
    >
      <form id="tenant-form" onSubmit={handleSubmit} className="space-y-5" noValidate>
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-error/25 bg-error/5 px-3.5 py-3 text-sm text-error"
          >
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="tenant-name" required className="sm:col-span-2">
            <Input
              id="tenant-name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Maria Santos"
              autoFocus
            />
          </Field>
          <Field label="Contact number" htmlFor="tenant-contact" required hint="Mobile or landline">
            <Input
              id="tenant-contact"
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              placeholder="0917 555 0142"
              inputMode="tel"
            />
          </Field>
          <Field
            label="Emergency contact"
            htmlFor="tenant-emergency"
            hint="Name and number of a family member"
          >
            <Input
              id="tenant-emergency"
              value={emergency}
              onChange={(event) => setEmergency(event.target.value)}
              placeholder="Rosa Santos · 0918 220 4411"
            />
          </Field>
          <Field label="Address" htmlFor="tenant-address" className="sm:col-span-2">
            <Textarea
              id="tenant-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Purok 2, Brgy. San Isidro, Cebu City"
            />
          </Field>
        </div>

        {!tenant ? (
          <div className="rounded-card border border-line bg-pale/60 p-4">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={assignNow}
                onChange={(event) => setAssignNow(event.target.checked)}
                className="mt-1 h-5 w-5 rounded border-line text-royal focus:ring-royal"
                disabled={availableRooms.length === 0}
              />
              <span>
                <span className="block text-[15px] font-medium text-navy">Assign a room now</span>
                <span className="block text-[13px] text-muted">
                  {availableRooms.length === 0
                    ? "No rooms are free right now. You can assign a room later from the tenant's profile."
                    : "Start the rental agreement together with the registration."}
                </span>
              </span>
            </label>

            {assignNow && availableRooms.length > 0 ? (
              <div className="mt-4 space-y-4 border-t border-line pt-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Room" htmlFor="tenant-room" required>
                    <Select
                      id="tenant-room"
                      value={roomId}
                      onChange={(event) => handleRoomChange(event.target.value)}
                    >
                      {availableRooms.map((room) => (
                        <option key={room.id} value={room.id}>
                          Room {room.room_number} · {peso(room.monthly_rent, { whole: true })}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Rental start date" htmlFor="tenant-start" required>
                    <Input
                      id="tenant-start"
                      type="date"
                      value={startDate}
                      onChange={(event) => setStartDate(event.target.value)}
                    />
                  </Field>
                  <Field label="Monthly rent (₱)" htmlFor="tenant-rent" required>
                    <Input
                      id="tenant-rent"
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={rent}
                      onChange={(event) => setRent(event.target.value)}
                    />
                  </Field>
                  <Field label="Payment due day" htmlFor="tenant-due" required>
                    <Input
                      id="tenant-due"
                      type="number"
                      min={1}
                      max={31}
                      value={dueDay}
                      onChange={(event) => setDueDay(event.target.value)}
                    />
                  </Field>
                  <Field label="Security deposit (₱)" htmlFor="tenant-deposit">
                    <Input
                      id="tenant-deposit"
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={deposit}
                      onChange={(event) => setDeposit(event.target.value)}
                    />
                  </Field>
                  <Field label="Advance payment (₱)" htmlFor="tenant-advance">
                    <Input
                      id="tenant-advance"
                      type="number"
                      min={0}
                      step="0.01"
                      inputMode="decimal"
                      value={advance}
                      onChange={(event) => setAdvance(event.target.value)}
                    />
                  </Field>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </form>
    </Modal>
  );
}
