import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/utility";

/** A Home widget: a frosted card with a small mono label and, optionally, a link or control at the top right. */
export function Widget({
  label,
  link,
  control,
  className,
  bodyClassName,
  children,
}: {
  label: string;
  link?: { to: string; text: string };
  control?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}) {
  const id = `swift-widget-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className={cn("swift-card flex min-w-0 flex-col gap-3 overflow-hidden", className)}>
      <header className="flex min-h-5 items-center justify-between gap-3">
        <h2 id={id} className="font-azeret text-[11px] font-medium uppercase leading-4 tracking-[0.08em] text-text-neutral-weak">
          {label}
        </h2>
        {link ? (
          <Link
            to={link.to}
            className="font-rounded text-[13px] font-medium text-text-neutral-weak no-underline transition-colors hover:text-text-neutral-strong"
          >
            {link.text}
          </Link>
        ) : (
          control
        )}
      </header>
      <div className={cn("flex min-h-0 flex-1 flex-col", bodyClassName)}>{children}</div>
    </section>
  );
}

/** A quiet line for a widget with nothing to show yet. */
export function WidgetNote({ children }: { children: ReactNode }) {
  return <p className="font-inter text-sm leading-5 text-text-neutral-weak">{children}</p>;
}
