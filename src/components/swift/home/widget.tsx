import type { ReactNode } from "react";
import { cn } from "@/utility";

/** The small mono label every widget opens with. */
export function WidgetLabel({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <h2
      id={id}
      className={cn(
        "font-azeret text-[11px] font-medium uppercase leading-4 tracking-[0.1em] text-[var(--swift-text-muted)]",
        className,
      )}
    >
      {children}
    </h2>
  );
}

/** A quiet line for a widget with nothing to show yet. */
export function WidgetNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-rounded text-[13px] leading-5 text-[var(--swift-text-muted)]", className)}>{children}</p>;
}
