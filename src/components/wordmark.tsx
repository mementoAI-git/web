import { cn } from "@/utility";

/** Memento's name, drawn the same way everywhere: lowercase at 28px, with a dot in the brand orange. */
export function Wordmark({ short = false, plainDot = false, className }: {
  /** Just the initial, for the slim rail. */
  short?: boolean;
  /** The dot takes the text colour, for orange backgrounds that would hide it. */
  plainDot?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("font-garamond text-[28px] font-semibold leading-9 tracking-tight text-text-neutral-strong", className)}>
      {short ? "m" : "memento"}
      {/* The fill token keeps the same orange in every theme; screen readers hear only the name. */}
      <span aria-hidden className={plainDot ? undefined : "text-fill-brand-strong"}>.</span>
    </span>
  );
}
