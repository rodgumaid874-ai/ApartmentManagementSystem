import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface FieldProps {
  label: string;
  htmlFor: string;
  children: ReactNode;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
}

export function Field({ label, htmlFor, children, error, hint, required, className }: FieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-[15px] font-medium text-navy">
        {label}
        {required ? <span className="ml-1 text-error">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="text-[13px] text-muted">{hint}</p> : null}
      {error ? (
        <p className="text-[13px] font-medium text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
