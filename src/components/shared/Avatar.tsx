import { cn } from "@/lib/utils";
import { initials } from "@/lib/format";

export function Avatar({
  name,
  className,
  tone = "royal",
}: {
  name: string;
  className?: string;
  tone?: "royal" | "eggplant";
}) {
  return (
    <span
      className={cn(
        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
        tone === "royal" ? "bg-royal-light text-royal-dark" : "bg-eggplant-light text-eggplant",
        className,
      )}
      aria-hidden="true"
    >
      {initials(name) || "?"}
    </span>
  );
}
