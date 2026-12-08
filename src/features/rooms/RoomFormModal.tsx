import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Check, CircleAlert } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { useData } from "@/data/DataProvider";
import { useToast } from "@/components/ui/toast";
import type { Room, RoomStatus } from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room?: Room | null;
}

export function RoomFormModal({ open, onOpenChange, room }: Props) {
  const { saveRoom } = useData();
  const { toast } = useToast();

  const [roomNumber, setRoomNumber] = useState("");
  const [description, setDescription] = useState("");
  const [rent, setRent] = useState("");
  const [status, setStatus] = useState<RoomStatus>("available");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRoomNumber(room?.room_number ?? "");
    setDescription(room?.description ?? "");
    setRent(room ? String(room.monthly_rent) : "");
    setStatus(room?.status ?? "available");
    setError(null);
  }, [open, room]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!roomNumber.trim()) {
      setError("Please enter the room number.");
      return;
    }
    const rentValue = Number(rent);
    if (!Number.isFinite(rentValue) || rentValue <= 0) {
      setError("Please enter the monthly rent, for example 3500.");
      return;
    }

    setSaving(true);
    try {
      await saveRoom(
        {
          room_number: roomNumber.trim(),
          description: description.trim(),
          monthly_rent: rentValue,
          status,
        },
        room?.id,
      );
      toast({
        title: room ? `Room ${roomNumber} updated` : `Room ${roomNumber} added`,
        description: room
          ? "The room details have been saved."
          : "You can now assign a tenant when the room is ready.",
      });
      onOpenChange(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the room.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={room ? `Edit Room ${room.room_number}` : "Add a new room"}
      description={
        room
          ? "Update the room details. Occupancy changes when a tenant is assigned or leaves."
          : "Rooms start as available or under maintenance."
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="room-form" disabled={saving}>
            <Check className="h-4 w-4" aria-hidden="true" />
            {saving ? "Saving…" : room ? "Save changes" : "Add room"}
          </Button>
        </>
      }
    >
      <form id="room-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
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
          <Field label="Room number" htmlFor="room-number" required hint="For example: 101 or Room A">
            <Input
              id="room-number"
              value={roomNumber}
              onChange={(event) => setRoomNumber(event.target.value)}
              placeholder="101"
              autoFocus
            />
          </Field>
          <Field label="Monthly rent (₱)" htmlFor="room-rent" required>
            <Input
              id="room-rent"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={rent}
              onChange={(event) => setRent(event.target.value)}
              placeholder="3500"
            />
          </Field>
        </div>

        <Field
          label="Description"
          htmlFor="room-description"
          hint="Optional: floor, bathroom, or notes about the room."
        >
          <Textarea
            id="room-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Second floor · corner room · own bathroom"
          />
        </Field>

        <Field
          label="Room status"
          htmlFor="room-status"
          hint={
            room?.status === "occupied"
              ? "This room is occupied. End the tenant's agreement to free it up."
              : "Available rooms can be assigned to a tenant."
          }
        >
          <Select
            id="room-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as RoomStatus)}
          >
            <option value="available">Available</option>
            <option value="maintenance">Under Maintenance</option>
            {room?.status === "occupied" ? (
              <option value="occupied" disabled>
                Occupied (has an active tenant)
              </option>
            ) : null}
          </Select>
        </Field>
      </form>
    </Modal>
  );
}
