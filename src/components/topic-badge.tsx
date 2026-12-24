import { cn } from "@/utility";

/**
 * A reflection's topic, as the reflection cards show it: a soft pill with a coloured dot (green for
 * People I Love, amber for everything else) and the topic's name.
 */
export function TopicBadge({ label, slug, className }: { label: string; slug?: string | null; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--text-neutral-strong)_8%,transparent)] px-2 py-0.5 font-inter text-xs font-medium text-text-neutral-strong",
        className,
      )}
    >
      <span
        aria-hidden
        className={cn("size-2 shrink-0 rounded-full", slug === "people-i-love" ? "bg-fill-overview-voice" : "bg-fill-warning-strong")}
      />
      <span className="truncate">{label}</span>
    </span>
  );
}
