import "@/components/modal/memory-insights/insights.css";
import { ChevronRight } from "lucide-react";
import { cn } from "@/utility";
import { Link } from "react-router-dom";
import { Wordmark } from "@/components/wordmark";
import { Button } from "@/components/ui/button";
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

const planNames = { free: "free", legacy: "legacy" } as Record<string, string>;

/** The plan as a wordmark with its action, then a row into Billing. */
export function PlanSummaryCard({
  canUseBilling = true,
  upgradeLabel = "Upgrade",
  className,
}: {
  canUseBilling?: boolean;
  /** The free plan's button. */
  upgradeLabel?: string;
  className?: string;
}) {
  const { summary } = useSubscriptionSummary();
  // The row is the only way into Billing here, so it stays while the plan loads or fails to.
  if (!summary && !canUseBilling) return null;
  const isFree = summary?.tier === "free";
  return (
    <section aria-label="Your plan" className={cn("plan-card", className)}>
      <div className="plan-card-top">
        <h2 className="min-w-0 truncate font-garamond text-[28px] leading-9 tracking-tight text-text-neutral-strong">
          <Wordmark />
          {summary ? (
            <>
              {" "}
              <em className="font-normal text-text-neutral-weak">{planNames[summary.tier] ?? "pro"}</em>
            </>
          ) : null}
        </h2>
        {summary && (isFree || canUseBilling) ? (
          <Button asChild variant="pebble">
            <Link to={isFree ? "/pricing" : "/settings/billing"}>{isFree ? upgradeLabel : "Manage plan"}</Link>
          </Button>
        ) : null}
      </div>
      {canUseBilling ? (
        <Link to="/settings/billing" className="plan-card-row font-inter text-[15px] font-medium text-text-neutral-strong">
          <span className="min-w-0 flex-1 truncate">Usage and plan</span>{" "}
          {!summary || isFree ? null : (
            <span className="shrink-0 text-sm font-normal text-text-neutral-weak">{planStatusLabel(summary)}</span>
          )}
          <ChevronRight className="size-5 shrink-0 text-icon-neutral-weak" strokeWidth={1.75} aria-hidden />
        </Link>
      ) : null}
    </section>
  );
}
