import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  tone?: "royal" | "eggplant" | "success" | "warning" | "error" | "navy";
  note?: string;
  onClick?: () => void;
}

const TONES = {
  royal: "bg-royal-light text-royal-dark",
  eggplant: "bg-eggplant-light text-eggplant",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning-dark",
  error: "bg-error/10 text-error",
  navy: "bg-slate-100 text-navy",
};

export function StatCard({ label, value, icon: Icon, tone = "royal", note, onClick }: StatCardProps) {
  const content = (
    <Card
      className={cn(
        "flex h-full items-start gap-4 p-5",
        onClick && "cursor-pointer transition hover:border-royal/40 hover:shadow-pop",
      )}
    >
      <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-lg", TONES[tone])}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="mt-1 truncate text-2xl font-bold tracking-tight text-navy">{value}</p>
        {note ? <p className="mt-1 text-[13px] leading-snug text-muted">{note}</p> : null}
      </div>
    </Card>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="text-left">
        {content}
      </button>
    );
  }
  return content;
}
