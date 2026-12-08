import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { PAYMENT_STATUS_META, ROOM_STATUS_META } from "@/lib/status";
import type { PaymentStatus, RoomStatus } from "@/lib/types";

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <Badge className={cn(meta.badge, className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} aria-hidden="true" />
      {meta.label}
    </Badge>
  );
}

export function TenantStatusBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge className="border-success/20 bg-success/10 text-success">Active</Badge>
  ) : (
    <Badge className="border-line bg-slate-100 text-muted">Former</Badge>
  );
}

export function RoomStatusBadge({
  status,
  className,
}: {
  status: RoomStatus;
  className?: string;
}) {
  const meta = ROOM_STATUS_META[status];
  return <Badge className={cn(meta.badge, className)}>{meta.label}</Badge>;
}
