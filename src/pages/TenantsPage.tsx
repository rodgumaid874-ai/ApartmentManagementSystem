import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus, SearchX, Users } from "lucide-react";
import { useData } from "@/data/DataProvider";
import { PageHeader } from "@/components/shared/PageHeader";
import { SearchInput } from "@/components/shared/SearchInput";
import { EmptyState } from "@/components/shared/EmptyState";
import { Avatar } from "@/components/shared/Avatar";
import { TenantStatusBadge } from "@/components/shared/StatusBadges";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TableWrapper, Td, Th, Tr } from "@/components/ui/table";
import { TenantFormModal } from "@/features/tenants/TenantFormModal";
import { buildTenantSummaries } from "@/lib/selectors";
import { formatDateShort, ordinal, peso } from "@/lib/format";
import { cn } from "@/lib/utils";

const FILTERS = [
  { value: "active", label: "Active tenants", short: "Active" },
  { value: "former", label: "Former tenants", short: "Former" },
  { value: "all", label: "All tenants", short: "All" },
] as const;

type Filter = (typeof FILTERS)[number]["value"];

export function TenantsPage() {
  const { data } = useData();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("active");
  const [formOpen, setFormOpen] = useState(false);

  const summaries = useMemo(() => buildTenantSummaries(data), [data]);
  const activeCount = summaries.filter((summary) => summary.active).length;

  const counts: Record<Filter, number> = {
    active: activeCount,
    former: summaries.length - activeCount,
    all: summaries.length,
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return summaries.filter((summary) => {
      if (filter === "active" && !summary.active) return false;
      if (filter === "former" && summary.active) return false;
      if (!query) return true;
      return (
        summary.tenant.full_name.toLowerCase().includes(query) ||
        summary.tenant.contact_number.toLowerCase().includes(query) ||
        (summary.room?.room_number ?? "").toLowerCase().includes(query)
      );
    });
  }, [summaries, search, filter]);

  return (
    <div>
      <PageHeader
        title="Tenants"
        description="Everyone who rents with you now, and everyone who rented before."
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-5 w-5" aria-hidden="true" />
            Register tenant
          </Button>
        }
      />

      <div className="mb-5 space-y-4">
        <div
          className="grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-white p-1.5"
          role="group"
          aria-label="Filter tenants"
        >
          {FILTERS.map((option) => {
            const selected = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                aria-pressed={selected}
                className={cn(
                  "rounded-lg px-2 py-2.5 text-[15px] transition sm:px-4",
                  selected
                    ? "bg-royal font-semibold text-white"
                    : "font-medium text-muted hover:bg-pale hover:text-navy",
                )}
              >
                <span className="hidden sm:inline">{option.label}</span>
                <span className="sm:hidden">{option.short}</span>
                <span
                  className={cn(
                    "ml-1.5 rounded-full px-2 py-0.5 text-xs font-semibold sm:ml-2",
                    selected ? "bg-white/20" : "bg-slate-100",
                  )}
                >
                  {counts[option.value]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by name, contact number or room"
            className="flex-1"
          />
          <p className="text-[13px] text-muted sm:whitespace-nowrap">
            {filtered.length} {filtered.length === 1 ? "tenant" : "tenants"}
          </p>
        </div>

        <Card>
          <CardContent className="p-0">
            {summaries.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No tenants yet"
                description="Register the first tenant to start keeping their rental history in one place."
                compact
                action={
                  <Button onClick={() => setFormOpen(true)}>
                    <Plus className="h-5 w-5" aria-hidden="true" />
                    Register tenant
                  </Button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No tenants match"
                description="Try a different name, or choose another tenant filter."
                compact
              />
            ) : (
              <>
                {/* Phone layout: one readable card per tenant instead of a wide table. */}
                <ul className="divide-y divide-line md:hidden">
                  {filtered.map((summary) => (
                    <li key={summary.tenant.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar name={summary.tenant.full_name} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-navy">
                              {summary.tenant.full_name}
                            </p>
                            <p className="text-[13px] text-muted">
                              {summary.tenant.contact_number}
                            </p>
                          </div>
                        </div>
                        <TenantStatusBadge active={summary.active} />
                      </div>

                      <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
                        <div>
                          <dt className="text-muted">Room</dt>
                          <dd className="font-medium text-navy">
                            {summary.room ? `Room ${summary.room.room_number}` : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Monthly rent</dt>
                          <dd className="font-medium text-navy">
                            {summary.contract ? peso(summary.contract.monthly_rent) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Due day</dt>
                          <dd className="font-medium text-navy">
                            {summary.contract ? ordinal(summary.contract.due_day) : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted">Started</dt>
                          <dd className="font-medium text-navy">
                            {summary.contract ? formatDateShort(summary.contract.start_date) : "—"}
                          </dd>
                        </div>
                      </dl>

                      <Button variant="secondary" size="sm" className="mt-3 w-full" asChild>
                        <Link to={`/tenants/${summary.tenant.id}`}>
                          Open tenant profile
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </li>
                  ))}
                </ul>

                <div className="hidden md:block">
                  <TableWrapper>
                    <thead>
                      <tr>
                        <Th>Tenant</Th>
                        <Th>Room</Th>
                        <Th>Monthly rent</Th>
                        <Th>Due day</Th>
                        <Th>Started</Th>
                        <Th>Status</Th>
                        <Th className="text-right">Action</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((summary) => (
                        <Tr key={summary.tenant.id}>
                          <Td>
                            <div className="flex items-center gap-3">
                              <Avatar name={summary.tenant.full_name} />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-navy">
                                  {summary.tenant.full_name}
                                </p>
                                <p className="text-[13px] text-muted">
                                  {summary.tenant.contact_number}
                                </p>
                              </div>
                            </div>
                          </Td>
                          <Td>
                            {summary.room ? (
                              <span className="font-medium">Room {summary.room.room_number}</span>
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </Td>
                          <Td>
                            {summary.contract
                              ? peso(summary.contract.monthly_rent, { whole: true })
                              : "—"}
                          </Td>
                          <Td className="text-muted">
                            {summary.contract ? ordinal(summary.contract.due_day) : "—"}
                          </Td>
                          <Td className="text-muted">
                            {summary.contract ? formatDateShort(summary.contract.start_date) : "—"}
                          </Td>
                          <Td>
                            <TenantStatusBadge active={summary.active} />
                          </Td>
                          <Td className="text-right">
                            <Button size="sm" variant="ghost" asChild>
                              <Link to={`/tenants/${summary.tenant.id}`}>
                                Open
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </Button>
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
      </div>

      <TenantFormModal open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
