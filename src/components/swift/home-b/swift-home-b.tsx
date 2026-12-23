import "./swift-home-b.css";
import { PanelLeft, SlidersHorizontal } from "lucide-react";
import { Wordmark } from "@/components/wordmark";
import WelcomeSection from "@/pages/dashboard/overview/sections/welcome-section";
import DailyPromptSection from "@/pages/dashboard/overview/sections/daily-prompt-section";
import RecentStoriesSection from "@/pages/dashboard/overview/sections/recent-stories-section";
import BrowseTopics from "@/pages/dashboard/overview/sections/browse-topics";
import { cn } from "@/utility";
import { SwiftAccountControls } from "../swift-top-bar";
import { PanelAmbience, PanelCalendar, PanelInsight, PanelOnThisDay, PanelWeather } from "./panel-widgets";
import { usePanelOpen } from "./use-panel-open";

const roundButton =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--swift-soft)] text-[var(--swift-text)] transition-[background-color,transform] hover:bg-[var(--swift-soft-hover)] active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--swift-text)]";

/** The panel's widgets, top to bottom. On phones the same cards sit in one sideways row under the greeting. */
function PanelWidgets({ row = false }: { row?: boolean }) {
  const size = row ? "w-[300px] shrink-0 snap-start" : undefined;
  return (
    <>
      <PanelCalendar className={size} />
      <PanelWeather className={size} />
      <PanelInsight className={size} />
      <PanelAmbience className={size} />
      <PanelOnThisDay className={size} />
    </>
  );
}

/**
 * Swift Home B: a widget panel on the left that can be hidden, and a calm feed on the right with the
 * greeting, the writing box, today's reflections, recent stories and more topics. Phones get the feed
 * only, with the widgets in a row under the greeting.
 */
export function SwiftHomeB() {
  const [panelOpen, setPanelOpen] = usePanelOpen();

  return (
    <div className="swift-home-b relative flex h-full min-h-0 w-full" data-panel={panelOpen ? "open" : "closed"}>
      <aside
        aria-label="Widgets"
        data-open={panelOpen ? "" : undefined}
        inert={!panelOpen}
        aria-hidden={!panelOpen}
        className="swift-home-b-panel max-md:hidden"
      >
        <div className="swift-home-b-panel-inner flex h-full w-[440px] flex-col">
          <div className="flex shrink-0 items-center justify-between px-6 pb-4 pt-6">
            <Wordmark className="text-[var(--swift-text)]" />
            <button type="button" aria-label="Hide panel" title="Hide panel" onClick={() => setPanelOpen(false)} className={roundButton}>
              <PanelLeft className="size-5" strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <div className="swift-home-b-panel-scroll hide-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto [&>*]:shrink-0 px-6 pb-[calc(var(--swift-dock-clearance)+8px)] pt-1">
            <PanelWidgets />
            <button
              type="button"
              className="mx-auto mt-2 flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-[var(--swift-soft)] px-5 font-rounded text-[15px] font-semibold text-[var(--swift-text)] transition-[background-color,transform] hover:bg-[var(--swift-soft-hover)] active:scale-[0.97]"
            >
              <SlidersHorizontal className="size-4" strokeWidth={2} aria-hidden />
              Edit widgets
            </button>
          </div>
        </div>
      </aside>

      <div className="swift-home-b-main relative flex min-h-0 min-w-0 flex-1 flex-col">
        {/* With the panel hidden, its button and the wordmark wait top left. */}
        <div
          className={cn(
            "absolute left-6 top-6 z-20 flex items-center gap-3 transition-opacity duration-300 max-md:hidden",
            panelOpen ? "pointer-events-none opacity-0" : "opacity-100",
          )}
          aria-hidden={panelOpen}
          inert={panelOpen}
        >
          <button type="button" aria-label="Show panel" title="Show panel" onClick={() => setPanelOpen(true)} className={roundButton}>
            <PanelLeft className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
          <Wordmark className="text-[var(--swift-text)]" />
        </div>
        <SwiftAccountControls className="absolute right-4 top-4 z-20 sm:right-6 sm:top-6" />

        <div className="swift-home-b-scroll hide-scrollbar min-h-0 flex-1 overflow-y-auto">
          <div className="swift-home-b-feed swift-feed mx-auto flex w-full max-w-[808px] flex-col gap-12 px-4 pb-[var(--swift-dock-clearance)] sm:px-6">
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
            <BrowseTopics />
          </div>
        </div>
      </div>
    </div>
  );
}
