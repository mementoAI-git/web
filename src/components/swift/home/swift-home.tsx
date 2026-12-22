import dayjs from "dayjs";
import { useMemo } from "react";
import { useStore } from "@/hooks/use-store";
import { SwiftAccountControls } from "../swift-top-bar";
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

function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

/**
 * Swift's Home: a greeting with the date, the streak and profile beside it, then a fixed widget grid
 * up to 1200px wide. On computers the grid has six 183px columns and four rows that shrink from 176px
 * to 132px so the whole board sits above the dock; tablets use two columns and phones one, in order.
 */
export function SwiftHome() {
  const { user } = useStore();
  const now = useMemo(() => dayjs(), []);
  const name = user?.first_name?.trim();

  return (
    <div className="mx-auto flex w-full max-w-[1248px] flex-col px-4 pt-4 sm:px-6 sm:pt-[38px] lg:h-full lg:min-h-[724px]">
      <header className="flex shrink-0 items-start justify-between gap-4 pb-6 sm:pb-7">
        <div className="min-w-0">
          <p className="font-azeret text-[11px] font-medium uppercase leading-4 tracking-[0.1em] text-[var(--swift-text-muted)]">
            {now.format("ddd · DD · MM · YYYY")}
          </p>
          <h1 className="mt-2 font-garamond text-[30px] leading-[38px] tracking-[-0.01em] text-[var(--swift-text)] sm:text-[36px] sm:leading-[44px]">
            {greeting(now.hour())}
            {name ? `, ${name}` : ""}
          </h1>
        </div>
        <SwiftAccountControls className="sm:mt-3" />
      </header>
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
  );
}
