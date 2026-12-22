import {
  AmbienceWidget,
  CalendarWidget,
  InsightWidget,
  InYourWordsWidget,
  OnThisDayWidget,
  RecentStoriesWidget,
  ReflectionWidget,
  TopicsWidget,
} from "./widgets";

/**
 * Swift's Home: a fixed widget grid, up to 1200px wide, ordered by importance.
 * Phones stack the widgets in the same order; tablets use two columns; computers twelve.
 */
export function SwiftHome() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pt-2 sm:px-6 sm:pt-4 lg:px-8">
      <h1 className="sr-only">Home</h1>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-5">
        <OnThisDayWidget className="min-h-[300px] md:col-span-6 md:min-h-[340px] lg:col-span-5 lg:row-span-2" />
        <ReflectionWidget className="md:col-span-3 lg:col-span-4" />
        <CalendarWidget className="md:col-span-3 lg:col-span-3 lg:row-span-2" />
        <InsightWidget className="md:col-span-3 lg:col-span-4" />
        <RecentStoriesWidget className="md:col-span-3 lg:col-span-5" />
        <AmbienceWidget className="md:col-span-3 lg:col-span-3" />
        <TopicsWidget className="md:col-span-3 lg:col-span-4" />
        <InYourWordsWidget className="md:col-span-6 lg:col-span-12" />
      </div>
    </div>
  );
}
