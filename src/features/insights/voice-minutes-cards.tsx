import { AudioLines } from "lucide-react";
import useSWR from "swr";
import { cn } from "@/utility";
import {
  formatVoiceMinutes,
  parseVoiceUsage,
  voiceMinutes,
  voiceUsageKey,
} from "@/features/voice/usage";

function resetLabel(date: Date | null): string | null {
  return date ? date.toLocaleDateString(undefined, { month: "short", day: "numeric" }) : null;
}

/**
 * Voice mode minutes, top of the Milestones tab: this month (starts over at
 * midnight on the 1st, local time) and all time, two lines each. On the free
 * plan the month counts against its allowance; the reset date and what is left
 * are spelled out in Billing, and here for screen readers.
 */
export function VoiceMinutesCards() {
  const { data, isLoading } = useSWR<{ data: unknown }>(voiceUsageKey());
  const usage = parseVoiceUsage(data?.data);
  if (!usage && !isLoading) return null;

  const allTime = usage ? formatVoiceMinutes(usage.allTimeSeconds) : "—";
  const resets = resetLabel(usage?.monthResetsAt ?? null);
  const limitMinutes = usage?.freeLimitSeconds ? voiceMinutes(usage.freeLimitSeconds) : 0;
  const usedMinutes = limitMinutes - voiceMinutes(usage?.freeLeftSeconds ?? 0);
  const usedUp = limitMinutes > 0 && usedMinutes >= limitMinutes;
  const month = !usage
    ? "—"
    : limitMinutes
      ? `${usedMinutes} of ${limitMinutes} min`
      : formatVoiceMinutes(usage.monthSeconds);

  return (
    <div className="grid grid-cols-2 gap-3" aria-label="Voice mode minutes">
      <VoiceCard
        label="Voice this month"
        value={month}
        description={`Voice mode this month: ${month}${resets ? `. Starts over ${resets}` : ""}`}
        warning={usedUp}
      />
      <VoiceCard label="Voice all time" value={allTime} description={`Voice mode all time: ${allTime}`} />
    </div>
  );
}

function VoiceCard({ label, value, description, warning = false }: {
  label: string;
  value: string;
  description: string;
  warning?: boolean;
}) {
  return (
    <section className="insights-card min-w-0 flex-col gap-0.5 px-4 py-3" aria-label={description}>
      <p className="flex min-w-0 items-center gap-1.5 font-inter text-sm text-text-neutral-weak">
        <AudioLines className="size-4 shrink-0 text-v3-brand-strong max-[374px]:hidden" aria-hidden />
        <span className="truncate">{label}</span>
      </p>
      <p className={cn("font-inter text-lg font-semibold tabular-nums", warning ? "text-text-warning-strong" : "text-text-neutral-strong")}>
        {value}
      </p>
    </section>
  );
}
