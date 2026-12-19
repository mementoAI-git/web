import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSubscriptionSummary } from "@/features/pricing/use-subscription-summary";
import type { SubscriptionSummary } from "@/features/pricing/types";

/** The app's plan status line: "Active", "Trial", "Past due" and so on. */
function planStatusLabel(summary: SubscriptionSummary) {
  if (summary.cancel_at_period_end) return "Cancels at period end";
  if (summary.status === "trialing") return "Trial";
  if (summary.status === "past_due") return "Past due";
  if (summary.status === "paused") return "Paused";
  if (summary.status === "cancelled") return "Cancelled";
  return "Active";
}

export function PlanSummaryCard({
  onNavigate,
}: {
  onNavigate: (href: string) => void;
}) {
  const { summary } = useSubscriptionSummary();
  if (!summary) return null;
  const isFree = summary.tier === "free";
  // The app's copy: a short title, and on paid plans a status line.
  const title = isFree
    ? "Unlock more with Pro"
    : summary.tier === "legacy"
      ? "Your Legacy plan"
      : "You’re on Memento Pro";
  return (
    <section
      aria-label="Your plan"
      // Free plans get the bright billing card, as a nudge toward upgrading.
      className={cn("insights-card insights-plan", isFree && "insights-plan-free")}
      // A click anywhere on the free card upgrades. The button stays the keyboard and screen reader path.
      onClick={isFree ? () => onNavigate("/pricing") : undefined}
    >
      <div className="min-w-0 flex-1">
        <h3 className="insights-plan-title font-inter text-base font-semibold text-text-neutral-strong">
          {title}
        </h3>
        {isFree ? null : (
          <p className="insights-plan-body mt-1 max-w-sm font-inter text-xs text-text-neutral-weak sm:text-sm">
            {planStatusLabel(summary)}
          </p>
        )}
      </div>
      <Button
        size="sm"
        variant="ghost"
        className="insights-plan-action"
        onClick={(event) => {
          // The free card handles clicks too; don't navigate twice.
          event.stopPropagation();
          onNavigate(isFree ? "/pricing" : "/settings/billing");
        }}
      >
        {isFree ? "Upgrade" : summary.tier === "legacy" ? "Manage" : "Manage plan"}
      </Button>
    </section>
  );
}
