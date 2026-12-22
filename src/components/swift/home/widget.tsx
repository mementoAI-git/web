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

/** A Home widget: a frosted card, 20px round, with its label at the top. */
export function Widget({
  label,
  labelAside,
  className,
  bodyClassName,
  labelClassName,
  children,
}: {
  label: string;
  labelAside?: ReactNode;
  className?: string;
  bodyClassName?: string;
  labelClassName?: string;
  children: ReactNode;
}) {
  const id = `swift-widget-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={cn("swift-card flex min-w-0 flex-col overflow-hidden !pt-[22px]", className)}>
      <header className="flex items-center justify-between gap-3">
        <WidgetLabel id={id} className={labelClassName}>
          {label}
        </WidgetLabel>
        {labelAside}
      </header>
      <div className={cn("flex min-h-0 flex-1 flex-col", bodyClassName)}>{children}</div>
    </section>
  );
}

/** A quiet line for a widget with nothing to show yet. */
export function WidgetNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("font-rounded text-[13px] leading-5 text-[var(--swift-text-muted)]", className)}>{children}</p>;
}
