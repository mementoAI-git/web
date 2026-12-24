import "./swift-home-b.css";
import { useSubscriptionSummary } from "@/features/pricing/use-subscription-summary";
import { PlanSummaryCard } from "@/features/insights/plan-summary-card";
import { ChevronsLeft, ChevronsRight, SlidersHorizontal } from "lucide-react";
import { Wordmark } from "@/components/wordmark";
import WelcomeSection from "@/pages/dashboard/overview/sections/welcome-section";
import DailyPromptSection from "@/pages/dashboard/overview/sections/daily-prompt-section";
import RecentStoriesSection from "@/pages/dashboard/overview/sections/recent-stories-section";
import BrowseTopics from "@/pages/dashboard/overview/sections/browse-topics";
import { cn } from "@/utility";
import { SwiftAccountControls } from "../swift-top-bar";
import { PanelAmbience, PanelCalendar, PanelInsight, PanelOnThisDay, PanelShortcuts, PanelWeather } from "./panel-widgets";
import { usePanelOpen } from "./use-panel-open";
import { memo, useRef } from "react";
import { flushSync } from "react-dom";

/** The panel's slide, shared by the drawer (in CSS) and the feed and dock that make room for it. */
const PANEL_MS = 420;
const PANEL_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/** The panel's hide and show controls wear the streak chip's frosted pill, so the top row reads as one set. */
const chip =
  "swift-chip flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-rounded text-base font-semibold transition-[background-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong";

/** The panel's widgets, top to bottom. On phones the same cards sit in one sideways row under the greeting. */
/** Memento Pro, as on the Settings page, for accounts not on Pro. */
function PanelUpgrade({ className }: { className?: string }) {
  const { summary } = useSubscriptionSummary();
  if (summary?.tier !== "free") return null;
  // Just the plan and the button; Billing stays in Settings.
  return <PlanSummaryCard canUseBilling={false} upgradeLabel="Upgrade to Pro" className={cn("swift-plan-card", className)} />;
}

function PanelWidgets({ row = false }: { row?: boolean }) {
  const size = row ? "w-[300px] shrink-0 snap-start" : undefined;
  return (
    <>
      <PanelCalendar className={size} />
      <PanelWeather className={size} />
      <PanelUpgrade className={size} />
      <PanelInsight className={size} />
      <PanelAmbience className={size} />
      <PanelOnThisDay className={size} />
      <PanelShortcuts className={size} />
    </>
  );
}

/**
 * The panel's widgets and the feed don't change when the panel opens or closes, so they skip that
 * render and only the frame around them updates; a toggle then answers in the very next frame.
 */
const PanelContent = memo(function PanelContent() {
  return (
    <>
      <PanelWidgets />
      {/* Not built yet, so it says so instead of doing nothing. */}
      <button
        type="button"
        disabled
        className="mx-auto mt-1 flex h-10 shrink-0 cursor-default items-center gap-2 rounded-full px-4 font-rounded text-[15px] font-medium text-[var(--swift-text-muted)] opacity-70"
      >
        <SlidersHorizontal className="size-4" strokeWidth={2} aria-hidden />
        Edit widgets
        <span className="rounded-full bg-[var(--swift-soft)] px-2 py-0.5 text-[12px] font-semibold">Coming soon</span>
      </button>
    </>
  );
});

const FeedContent = memo(function FeedContent() {
  return (
    <>
      <WelcomeSection
        variant="swift"
        belowGreeting={
          <div className="hide-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-3 overflow-x-auto px-4 md:hidden">
            <PanelWidgets row />
          </div>
        }
      />
      <DailyPromptSection />
      <RecentStoriesSection layout="cards" />
      <BrowseTopics shuffle={false} />
    </>
  );
});

/**
 * Swift Home B: a widget panel on the left that can be hidden, and a calm feed on the right with the
 * greeting, the writing box, today's reflections, recent stories and more topics. Phones get the feed
 * only, with the widgets in a row under the greeting.
 */
export function SwiftHomeB() {
  const [panelOpen, setOpen] = usePanelOpen();
  const feedRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const glides = useRef<Animation[]>([]);

  /**
   * Opening or closing the panel moves the feed and the dock. Changing the layout frame by frame
   * stutters, so the layout changes at once and each one glides from where it was to where it lands.
   */
  const setPanelOpen = (next: boolean) => {
    // The feed is measured but its scroll box is moved, so the box's clipped edge travels with it.
    const dock = document.querySelector<HTMLElement>(".swift-dock");
    const movers = [
      { measure: feedRef.current, move: scrollRef.current },
      { measure: dock, move: dock },
    ].filter((mover): mover is { measure: HTMLElement; move: HTMLElement } => Boolean(mover.measure && mover.move));
    const before = movers.map(({ measure }) => measure.getBoundingClientRect().left);
    for (const glide of glides.current) glide.cancel();
    glides.current = [];
    flushSync(() => setOpen(next));
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    movers.forEach(({ measure, move }, index) => {
      const shift = before[index] - measure.getBoundingClientRect().left;
      if (Math.abs(shift) < 1 || typeof move.animate !== "function") return;
      glides.current.push(
        move.animate([{ transform: `translateX(${shift}px)` }, { transform: "translateX(0)" }], {
          duration: PANEL_MS,
          easing: PANEL_EASE,
        }),
      );
    });
  };

  return (
    <div className="swift-home-b relative flex h-full min-h-0 w-full" data-panel={panelOpen ? "open" : "closed"}>
      {/* With the panel hidden, its button and the wordmark wait top left. They belong to the page, not
          the feed, so they stay put while the feed makes room and the drawer slides over them. */}
      <div
        className={cn(
          "swift-home-b-corner absolute left-6 top-6 z-20 flex items-center gap-4 max-md:hidden",
          panelOpen ? "pointer-events-none opacity-0" : "opacity-100",
        )}
        aria-hidden={panelOpen}
        inert={panelOpen}
      >
        <Wordmark className="-translate-y-0.5 text-[var(--swift-text)]" />
        <button type="button" aria-label="Show widgets" title="Show widgets" onClick={() => setPanelOpen(true)} className={cn(chip, "w-12")}>
          <ChevronsRight className="size-5" strokeWidth={2} aria-hidden />
        </button>
      </div>
      <aside
        aria-label="Widgets"
        data-open={panelOpen ? "" : undefined}
        inert={!panelOpen}
        aria-hidden={!panelOpen}
        className="swift-home-b-panel max-md:hidden"
      >
        <div className="swift-home-b-panel-inner flex h-full w-[440px] flex-col">
          <div className="flex shrink-0 items-center justify-between px-6 pt-6">
            <Wordmark className="-translate-y-0.5 text-[var(--swift-text)]" />
            <button type="button" aria-label="Hide widgets" title="Hide widgets" onClick={() => setPanelOpen(false)} className={cn(chip, "w-12")}>
              <ChevronsLeft className="size-5" strokeWidth={2} aria-hidden />
            </button>
          </div>
          <div className="swift-home-b-panel-scroll hide-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto [&>*]:shrink-0 px-6 pt-7 pb-[calc(var(--swift-dock-clearance)+8px)]">
<PanelContent />
          </div>
        </div>
      </aside>

      <div className="swift-home-b-main relative flex min-h-0 min-w-0 flex-1 flex-col">
        <SwiftAccountControls className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6" />

        <div ref={scrollRef} className="swift-home-b-scroll hide-scrollbar mt-[72px] min-h-0 flex-1 overflow-y-auto sm:mt-20">
          <div ref={feedRef} className="swift-home-b-feed swift-feed mx-auto flex w-full max-w-[808px] flex-col gap-12 px-4 pb-[var(--swift-dock-clearance)] sm:px-6">
<FeedContent />
          </div>
        </div>
      </div>
    </div>
  );
}
