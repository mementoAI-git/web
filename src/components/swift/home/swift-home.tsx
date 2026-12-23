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
 * Swift's Home: the top bar with the greeting (sun by day, moon by night), the streak and the profile,
 * then a fixed widget grid up to 1200px wide. On computers the grid has six 183px columns and four
 * rows that shrink from 176px to 132px so the whole board sits above the dock; tablets use two
 * columns and phones one, in order.
 */
export function SwiftHome() {
  const { user } = useStore();
  const greeting = useMemo(() => getGreeting(), []);
  const bright = useMemo(() => shouldUseBrightWelcomeIcon(), []);
  const name = user?.nickname || user?.first_name || user?.last_name;

  return (
    <div className="flex w-full flex-col lg:h-full lg:min-h-[724px]">
      <SwiftTopBar
        heading
        className="shrink-0"
        title={
          <span className="flex min-w-0 items-center gap-3">
            <img src={bright ? brightButtonIcon : moonfaceIcon} alt="" className="size-7 shrink-0" />
            <span className="min-w-0 truncate font-normal">
              {name ? greeting : greeting.replace(/,$/, "")}
              {name ? (
                <i className="text-[var(--swift-text-muted)]">
                  {" "}
                  {name}
                  {getGreetingPunctuation(greeting)}
                </i>
              ) : null}
            </span>
          </span>
        }
      />
      <div className="mx-auto flex w-full max-w-[1248px] flex-col px-4 sm:px-6 lg:min-h-0 lg:flex-1">
      {/* Placed cell by cell as in the design: six columns, four rows that share the height left. */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:max-h-[764px] lg:min-h-0 lg:flex-1 lg:basis-0 lg:grid-cols-6 lg:grid-rows-[repeat(4,minmax(132px,176px))]">
        <OnThisDayWidget className="swift-fit min-h-[320px] md:col-span-2 lg:col-span-3 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:min-h-0" />
        <ReflectionWidget className="swift-fit min-h-[300px] lg:col-span-2 lg:col-start-4 lg:row-span-2 lg:row-start-1 lg:min-h-0" />
        <WeatherWidget className="swift-fit min-h-[150px] lg:col-start-6 lg:row-start-1 lg:min-h-0" />
        <InsightWidget className="swift-fit min-h-[176px] lg:col-start-6 lg:row-start-2 lg:min-h-0" />
        <BriefingWidget className="swift-fit min-h-[176px] lg:col-span-2 lg:col-start-1 lg:row-start-3 lg:min-h-0" />
        <CalendarWidget className="swift-fit md:row-span-2 lg:col-span-2 lg:col-start-3 lg:row-span-2 lg:row-start-3 lg:min-h-0" />
        <RecentStoriesWidget className="swift-fit min-h-[176px] lg:col-span-2 lg:col-start-5 lg:row-start-3 lg:min-h-0" />
        <AmbienceWidget className="swift-fit min-h-[176px] lg:col-span-2 lg:col-start-1 lg:row-start-4 lg:min-h-0" />
        <TopicsWidget className="swift-fit min-h-[176px] lg:col-start-5 lg:row-start-4 lg:min-h-0" />
        <InYourWordsWidget className="swift-fit min-h-[176px] lg:col-start-6 lg:row-start-4 lg:min-h-0" />
      </div>
      </div>
    </div>
  );
}
