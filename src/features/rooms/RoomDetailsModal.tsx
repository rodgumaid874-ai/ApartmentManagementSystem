import { Link } from "react-router-dom";
import { CalendarDays, Pencil, PhilippinePeso, UserPlus, UserRound } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { RoomStatusBadge } from "@/components/shared/StatusBadges";
import { useData } from "@/data/DataProvider";
import { activeContractForRoom, balanceOf } from "@/lib/status";
import { formatDate, ordinal, peso } from "@/lib/format";
import type { Room } from "@/lib/types";

interface Props {
  room: Room | null;
  onClose: () => void;
  onEdit: (room: Room) => void;
  onAssign: (room: Room) => void;
}

export function RoomDetailsModal({ room, onClose, onEdit, onAssign }: Props) {
  const { data } = useData();

  if (!room) return null;

  const contract = activeContractForRoom(room.id, data.contracts);
  const tenant = contract
    ? data.tenants.find((candidate) => candidate.id === contract.tenant_id)
    : undefined;
  const outstanding = contract
    ? data.periods
        .filter((period) => period.rental_contract_id === contract.id)
        .reduce((sum, period) => sum + balanceOf(period, data.payments), 0)
    : 0;

  return (
    <Modal
      open={Boolean(room)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={`Room ${room.room_number}`}
      description={room.description || "No description added for this room."}
      footer={
        <>
          <Button variant="secondary" onClick={() => onEdit(room)}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit room
          </Button>
          {tenant ? (
            <Button asChild>
              <Link to={`/tenants/${tenant.id}`}>
                <UserRound className="h-4 w-4" aria-hidden="true" />
                Open tenant profile
              </Link>
            </Button>
          ) : room.status !== "maintenance" ? (
            <Button onClick={() => onAssign(room)}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Assign tenant
            </Button>
          ) : null}
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <RoomStatusBadge status={room.status} />
          <span className="flex items-center gap-1.5 text-[15px] text-navy">
            <PhilippinePeso className="h-4 w-4 text-muted" aria-hidden="true" />
            <strong className="font-semibold">{peso(room.monthly_rent)}</strong>
            <span className="text-muted">per month</span>
          </span>
        </div>

        <dl className="grid gap-4 rounded-lg border border-line bg-pale/50 p-4 sm:grid-cols-2">
          <div>
            <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">Room number</dt>
            <dd className="mt-1 text-[15px] font-medium text-navy">{room.room_number}</dd>
          </div>
          <div>
            <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">Added on</dt>
            <dd className="mt-1 text-[15px] text-navy">{formatDate(room.created_at.slice(0, 10))}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-[13px] font-medium uppercase tracking-wide text-muted">
              Description
            </dt>
            <dd className="mt-1 text-[15px] text-navy">
              {room.description || "No description added."}
            </dd>
          </div>
        </dl>

        {tenant && contract ? (
          <div className="rounded-lg border border-line p-4">
            <p className="text-[13px] font-medium uppercase tracking-wide text-muted">
              Current tenant
            </p>
            <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-lg font-semibold text-navy">{tenant.full_name}</p>
                <p className="text-[15px] text-muted">{tenant.contact_number}</p>
              </div>
              <div className="text-right">
                <p className="text-[13px] text-muted">
                  Since {formatDate(contract.start_date)} · due every {ordinal(contract.due_day)}
                </p>
                <p
                  className={
                    outstanding > 0
                      ? "text-[15px] font-semibold text-error"
                      : "text-[15px] font-semibold text-success"
                  }
                >
                  {outstanding > 0 ? `${peso(outstanding)} outstanding` : "Fully paid"}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-line p-4">
            <p className="flex items-center gap-2 text-[15px] font-medium text-navy">
              <CalendarDays className="h-4 w-4 text-muted" aria-hidden="true" />
              No tenant in this room
            </p>
            <p className="mt-1 text-sm text-muted">
              {room.status === "maintenance"
                ? "This room is under maintenance. Set it to available when repairs are finished."
                : "Assign a tenant when someone moves in."}
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
