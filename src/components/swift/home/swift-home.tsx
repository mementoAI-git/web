import { useMemo } from "react";
import { useStore } from "@/hooks/use-store";
import brightButtonIcon from "@/assets/icon/noto_bright-button.svg";
import moonfaceIcon from "@/assets/icon/moonface.svg";
import {
  getGreeting,
  getGreetingPunctuation,
  shouldUseBrightWelcomeIcon,
} from "@/pages/dashboard/overview/sections/welcome-section-helpers";
import { SwiftTopBar } from "../swift-top-bar";
import {
  AmbienceWidget,
  BriefingWidget,
  CalendarWidget,
  InsightWidget,
  InYourWordsWidget,
  OnThisDayWidget,
  RecentStoriesWidget,
  ReflectionWidget,
  TopicsWidget,
  WeatherWidget,
} from "./widgets";

/**
 * Swift's Home: the top bar (Overview, the streak and the profile), the greeting (sun by day, moon by
 * night), then the widget grid up to 1200px wide. On computers the grid has six columns and four
 * 184px rows, kept at that size on any window height (the page scrolls instead of squeezing them);
 * tablets use two columns and phones one, in order.
 */
export function SwiftHome() {
  const { user } = useStore();
  const greeting = useMemo(() => getGreeting(), []);
  const bright = useMemo(() => shouldUseBrightWelcomeIcon(), []);
  const name = user?.nickname || user?.first_name || user?.last_name;

  return (
    // The shell's frame is window-tall, so Home carries its own room for the dock below the last row.
    <div className="flex w-full shrink-0 flex-col pb-[var(--swift-dock-clearance)]">
      <SwiftTopBar title="Overview" className="shrink-0" />
      <div className="mx-auto flex w-full max-w-[1248px] flex-col px-4 sm:px-6">
      {/* The greeting opens the page under the bar, lined up with the widgets. */}
      <h1 className="mb-4 flex min-w-0 shrink-0 items-center gap-2.5 font-garamond text-[26px] font-normal leading-[34px] text-[var(--swift-text)] sm:mb-5 sm:text-[30px] sm:leading-[38px]">
        <img src={bright ? brightButtonIcon : moonfaceIcon} alt="" className="size-6 shrink-0 sm:size-7" />
        <span className="min-w-0 truncate">
          {name ? greeting : greeting.replace(/,$/, "")}
          {name ? (
            <i className="text-[var(--swift-text-muted)]">
              {" "}
              {name}
              {getGreetingPunctuation(greeting)}
            </i>
          ) : null}
        </span>
      </h1>
      {/* Placed cell by cell as in the design: six columns, four rows at their own height; the page scrolls. */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-6 lg:grid-rows-[repeat(4,184px)]">
        <OnThisDayWidget className="swift-fit min-h-[320px] md:col-span-2 lg:col-span-3 lg:col-start-1 lg:row-span-2 lg:row-start-1" />
        <ReflectionWidget className="swift-fit min-h-[300px] lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1" />
        <WeatherWidget className="swift-fit min-h-[150px] lg:col-start-6 lg:row-start-1" />
        <InsightWidget className="swift-fit min-h-[176px] lg:col-start-6 lg:row-start-2" />
        <BriefingWidget className="swift-fit min-h-[176px] lg:col-span-2 lg:col-start-1 lg:row-start-3" />
        <CalendarWidget className="swift-fit md:row-span-2 lg:col-span-2 lg:col-start-3 lg:row-span-2 lg:row-start-3" />
        <RecentStoriesWidget className="swift-fit min-h-[176px] lg:col-span-2 lg:col-start-5 lg:row-start-3" />
        <AmbienceWidget className="swift-fit min-h-[176px] lg:col-span-2 lg:col-start-1 lg:row-start-4" />
        <TopicsWidget className="swift-fit min-h-[176px] lg:col-start-5 lg:row-start-4" />
        <InYourWordsWidget className="swift-fit min-h-[176px] lg:col-start-6 lg:row-start-4" />
      </div>
      </div>
    </div>
  );
}
