import { cn } from "@/utility";

/** The lowercase name, as in the sidebar and on Settings' plan card. Size and colour come from where it sits. */
export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-garamond font-semibold tracking-tight", className)}>memento</span>;
}
