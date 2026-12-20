import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/**
 * A settings field, as in the mobile app: the label above, its value left-aligned
 * below, and any action inside the field's right edge.
 */
export function SettingsFieldRow({
  htmlFor,
  label,
  hint,
  className,
  children,
}: {
  htmlFor: string;
  label: string;
  /** A short note under the field. */
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label
        htmlFor={htmlFor}
        className="text-[13px] font-medium text-text-neutral-weak"
      >
        {label}
      </Label>
      <div className="relative flex min-w-0 items-center">{children}</div>
      {hint ? (
        <p className="text-xs text-text-neutral-weaker">{hint}</p>
      ) : null}
    </div>
  );
}
