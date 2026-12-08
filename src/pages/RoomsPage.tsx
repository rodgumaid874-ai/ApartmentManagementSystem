import { useMemo, useState } from "react";
import { Building2, DoorOpen, Pencil, Plus, SearchX, UserRound } from "lucide-react";
import { useData } from "@/data/DataProvider";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { RoomStatusBadge } from "@/components/shared/StatusBadges";
import { EmptyState } from "@/components/shared/EmptyState";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { RoomFormModal } from "@/features/rooms/RoomFormModal";
import { AssignTenantModal } from "@/features/rooms/AssignTenantModal";
import { RoomDetailsModal } from "@/features/rooms/RoomDetailsModal";
import { activeContractForRoom } from "@/lib/status";
import { occupancy } from "@/lib/selectors";
import { peso } from "@/lib/format";
import type { Room, RoomStatus } from "@/lib/types";

export function RoomsPage() {
  const { data } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RoomStatus>("all");
  const [detailsRoom, setDetailsRoom] = useState<Room | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [assignRoom, setAssignRoom] = useState<Room | null>(null);

  const occ = occupancy(data);

  const tenantByRoom = useMemo(() => {
    const map = new Map<string, string>();
    for (const room of data.rooms) {
      const contract = activeContractForRoom(room.id, data.contracts);
      if (!contract) continue;
      const tenant = data.tenants.find((candidate) => candidate.id === contract.tenant_id);
      if (tenant) map.set(room.id, tenant.full_name);
    }
    return map;
  }, [data]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.rooms
      .filter((room) => {
        if (statusFilter !== "all" && room.status !== statusFilter) return false;
        if (!query) return true;
        const tenantName = tenantByRoom.get(room.id)?.toLowerCase() ?? "";
        return (
          room.room_number.toLowerCase().includes(query) ||
          room.description.toLowerCase().includes(query) ||
          tenantName.includes(query)
        );
      })
      .sort((a, b) => a.room_number.localeCompare(b.room_number));
  }, [data.rooms, search, statusFilter, tenantByRoom]);

  return (
    <div>
      <PageHeader
        title="Rooms"
        description="Keep track of every room, its rent and who is staying there."
        actions={
          <Button
            onClick={() => {
              setEditingRoom(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            Add room
          </Button>
        }
      />

      <Card className="mb-5">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by room number, description or tenant"
            className="flex-1"
          />
          <div className="sm:w-56">
            <Select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as "all" | RoomStatus)}
              aria-label="Filter rooms by status"
            >
              <option value="all">All statuses</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="maintenance">Under Maintenance</option>
            </Select>
          </div>
          <p className="text-[13px] text-muted sm:ml-2 sm:whitespace-nowrap">
            Showing {filtered.length} of {data.rooms.length} rooms
          </p>
        </CardContent>
      </Card>

      <div className="mb-5 flex flex-wrap gap-3 text-[13px]">
        <span className="rounded-full border border-royal/30 bg-royal-light px-3 py-1.5 font-medium text-royal-dark">
          {occ.occupied} occupied
        </span>
        <span className="rounded-full border border-success/30 bg-success/10 px-3 py-1.5 font-medium text-success">
          {occ.available} available
        </span>
        <span className="rounded-full border border-warning/30 bg-warning/10 px-3 py-1.5 font-medium text-warning-dark">
          {occ.maintenance} under maintenance
        </span>
      </div>

      {data.rooms.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No rooms yet"
          description="Start by adding the rooms you rent out. You can set the monthly rent and description for each one."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-5 w-5" aria-hidden="true" />
              Add your first room
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="No rooms match your search"
          description="Try a different room number, or choose a different status filter."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((room) => {
            const tenantName = tenantByRoom.get(room.id);
            return (
              <Card key={room.id} className="flex flex-col">
                <CardContent className="flex-1 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[13px] font-medium uppercase tracking-wide text-muted">
                        Room
                      </p>
                      <p className="text-2xl font-bold leading-tight text-navy">{room.room_number}</p>
                    </div>
                    <RoomStatusBadge status={room.status} />
                  </div>

                  <p className="mt-2 line-clamp-2 min-h-[40px] text-sm leading-relaxed text-muted">
                    {room.description || "No description added."}
                  </p>

                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-lg font-semibold text-navy">
                      {peso(room.monthly_rent, { whole: true })}
                    </span>
                    <span className="text-[13px] text-muted">/ month</span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-sm">
                    {tenantName ? (
                      <>
                        <UserRound className="h-4 w-4 text-royal" aria-hidden="true" />
                        <span className="truncate font-medium text-navy">{tenantName}</span>
                      </>
                    ) : (
                      <>
                        <DoorOpen className="h-4 w-4 text-muted" aria-hidden="true" />
                        <span className="text-muted">
                          {room.status === "maintenance" ? "Under maintenance" : "No tenant"}
                        </span>
                      </>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="justify-between gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setDetailsRoom(room)}>
                    View details
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingRoom(room);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <RoomFormModal open={formOpen} onOpenChange={setFormOpen} room={editingRoom} />

      <RoomDetailsModal
        room={detailsRoom}
        onClose={() => setDetailsRoom(null)}
        onEdit={(room) => {
          setDetailsRoom(null);
          setEditingRoom(room);
          setFormOpen(true);
        }}
        onAssign={(room) => {
          setDetailsRoom(null);
          setAssignRoom(room);
        }}
      />

      <AssignTenantModal
        open={Boolean(assignRoom)}
        onOpenChange={(open) => {
          if (!open) setAssignRoom(null);
        }}
        room={assignRoom}
      />
    </div>
  );
}
