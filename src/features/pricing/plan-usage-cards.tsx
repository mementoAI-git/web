import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import { connectionsMeter, voiceMeter, type UsageMeter } from "./plan-usage";
import type { SubscriptionUsage } from "./types";

function UsageMeterCard({ meter }: { meter: UsageMeter }) {
  return (
    <section aria-label={meter.title} className="settings-card flex flex-col gap-2 p-4 font-geist sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <h3 className="font-semibold text-text-neutral-strong">{meter.title}</h3>
        <span className="tabular-nums text-text-neutral-weak">{meter.value}</span>
      </div>
      {meter.percent !== null ? (
        <Progress
          value={meter.percent}
          aria-valuenow={meter.percent}
          aria-label={`${meter.title} used`}
          className="h-3 rounded-none bg-bg-neutral [&_[data-slot=progress-indicator]]:bg-fill-brand-strong"
        />
      ) : null}
      <p className="text-xs text-text-neutral-weak">{meter.detail}</p>
      {meter.warning ? (
        <p role="alert" className="text-xs text-text-warning-strong">
          {meter.warning}
        </p>
      ) : null}
    </section>
  );
}

/** Voice minutes and connections, styled like the billing storage card. */
export function PlanUsageCards({
  usage,
  isProOrAbove,
  className,
}: {
  usage: SubscriptionUsage | undefined;
  isProOrAbove: boolean;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-5 sm:grid-cols-2", className)}>
      <UsageMeterCard meter={voiceMeter(usage, isProOrAbove)} />
      <UsageMeterCard meter={connectionsMeter(usage, isProOrAbove)} />
    </div>
  );
}
