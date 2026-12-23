import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import dayjs from "dayjs";
import { ChevronRight, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import endpoint from "@/api/endpoint";
import type { IResponse } from "@/api/interface";
import { useInsights } from "@/features/insights/use-insights";
import { storyDestination } from "@/lib/story-destination";
import { Skeleton } from "@/components/ui/skeleton";
import type { IMemory } from "@/utility/interface";
import { cn } from "@/utility";
import { WidgetLabel, WidgetNote } from "../home/widget";
import { AccentedTitle, SignedPhoto, Vinyl } from "../home/widgets";
import { describeWeather, placeTime, storiesBetween, useAmbience, useNow, useOnThisDayPhotos, useWeather } from "../home/widget-data";

type Page<T> = IResponse<{ docs?: T[] }>;

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/* ---------- Calendar ---------- */

/** Today, the time where you are, and this week with a dot under each day you saved a story. */
export function PanelCalendar({ className }: { className?: string }) {
  const now = useNow();
  const today = dayjs(now);
  // Weeks start on Monday.
  const weekStart = today.startOf("day").subtract((today.day() + 6) % 7, "day");
  const weekKey = weekStart.format("YYYY-MM-DD");
  const { data } = useSWR<Page<IMemory>>(storiesBetween(weekStart, weekStart.add(7, "day"), 100));
  const storyDays = useMemo(
    () => new Set((data?.data?.docs ?? []).map((story) => dayjs(story.created_at).format("YYYY-MM-DD"))),
    [data],
  );
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => dayjs(weekKey).add(i, "day")), [weekKey]);
  const zoneLabel = useMemo(placeTime, []);

  return (
    <section aria-labelledby="swift-b-calendar" className={cn("swift-card swift-panel-card flex min-w-0 flex-col gap-4", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <WidgetLabel id="swift-b-calendar" className="text-[var(--swift-accent-text)]">
            {today.format("dddd")}
          </WidgetLabel>
          <p className="mt-1 font-garamond text-[56px] leading-[56px] tracking-[-0.02em] text-[var(--swift-text)]">{today.date()}</p>
        </div>
        <div className="shrink-0 text-right">
          <time dateTime={now.toISOString()} className="block font-rounded text-[30px] font-semibold leading-9 tabular-nums text-[var(--swift-text)]">
            {today.format("HH:mm")}
          </time>
          <span className="font-rounded text-[13px] text-[var(--swift-text-muted)]">{zoneLabel}</span>
        </div>
      </div>
      <ol aria-label="This week" className="grid grid-cols-7 gap-1 text-center">
        {days.map((day, i) => {
          const isToday = day.isSame(today, "day");
          const hasStory = storyDays.has(day.format("YYYY-MM-DD"));
          return (
            <li
              key={day.format("YYYY-MM-DD")}
              aria-current={isToday ? "date" : undefined}
              aria-label={`${day.format("dddd, MMMM D")}${hasStory ? ", a story saved" : ""}`}
              className={cn(
                "relative flex flex-col items-center gap-0.5 rounded-[14px] py-2",
                isToday ? "bg-[#FD661A] text-white" : "text-[var(--swift-text)]",
              )}
            >
              <span aria-hidden className={cn("font-azeret text-[11px] font-medium leading-4", isToday ? "text-white/85" : "text-[var(--swift-text-muted)]")}>
                {WEEKDAYS[i]}
              </span>
              <span aria-hidden className="font-rounded text-[20px] font-semibold leading-6 tabular-nums">{day.date()}</span>
              {hasStory && !isToday ? <span aria-hidden className="absolute bottom-0.5 size-1 rounded-full bg-[#FD661A]" /> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---------- Weather ---------- */

export function PanelWeather({ className }: { className?: string }) {
  const { place, weather, isLoading } = useWeather();
  const look = weather ? describeWeather(weather.code, weather.day) : null;
  return (
    <section
      aria-labelledby="swift-b-weather"
      className={cn("flex min-w-0 items-center justify-between gap-4 rounded-[22px] bg-[#3D6FC4] px-6 py-5 text-white", className)}
    >
      <div className="min-w-0">
        <WidgetLabel id="swift-b-weather" className="truncate text-white">
          {weather?.place ?? (place || "Weather")}
        </WidgetLabel>
        <p className="mt-1.5 truncate font-rounded text-[15px] leading-5" title={weather ? `${look?.text}, humidity ${weather.humidity}%` : undefined}>
          {weather && look ? `${look.text} · H ${weather.high}° L ${weather.low}°` : isLoading ? "" : "Add your city to your profile to see the weather."}
        </p>
      </div>
      {weather ? (
        <p className="shrink-0 font-garamond text-[56px] leading-[56px] tracking-[-0.02em]">{weather.temp}°</p>
      ) : isLoading ? (
        <Skeleton className="h-12 w-20 bg-white/20" />
      ) : null}
    </section>
  );
}

/* ---------- Insight ---------- */

/** The newest insight, then the latest story of the week as one to come back to. Opens Insights. */
export function PanelInsight({ className }: { className?: string }) {
  const { list, isLoading } = useInsights();
  const navigate = useNavigate();
  const insight = list?.insights?.[0];
  const weekStart = useMemo(() => dayjs().subtract(7, "day"), []);
  const { data } = useSWR<Page<IMemory>>(`${endpoint.memories}?page=1&limit=20&sort=-created_at`);
  const comeBackTo = (data?.data?.docs ?? []).find((story) => dayjs(story.created_at).isAfter(weekStart) && story.title?.trim());
  const open = () =>
    navigate("/insights", insight ? { state: { section: "insights", history: [{ kind: "insight", insight }] } } : undefined);

  return (
    <section aria-labelledby="swift-b-insight" className={cn("swift-insight relative flex min-w-0 flex-col rounded-[22px] p-6", className)}>
      <header className="flex items-center justify-between gap-3">
        <WidgetLabel id="swift-b-insight" className="text-[#424242]">
          Insight
        </WidgetLabel>
        <ChevronRight className="size-[18px] text-[#0a0a0a]" strokeWidth={2} aria-hidden />
      </header>
      {isLoading ? (
        <Skeleton className="mt-4 h-16 w-full bg-black/5" />
      ) : (
        <button type="button" onClick={open} className="mt-3 flex cursor-pointer flex-col text-left after:absolute after:inset-0 after:rounded-[22px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-[#0a0a0a]">
          <span className="line-clamp-4 font-garamond text-[26px] font-normal leading-8 text-[#0a0a0a]">
            {insight ? <AccentedTitle text={insight.title} /> : list?.generating ? "Finding patterns in your stories…" : "Insights appear once you’ve shared a few stories."}
          </span>
          {comeBackTo ? (
            <span className="mt-4 border-t border-black/10 pt-4 font-rounded text-[15px] leading-5 text-[#0a0a0a]">
              One to come back to: <span className="font-semibold">{comeBackTo.title}</span>
            </span>
          ) : null}
          {insight ? (
            <span className="mt-3 font-rounded text-[13px] text-[#424242]">
              From {insight.source_count} {insight.source_count === 1 ? "story" : "stories"}
            </span>
          ) : null}
        </button>
      )}
    </section>
  );
}

/* ---------- Ambience ---------- */

export function PanelAmbience({ className }: { className?: string }) {
  const { track, index, count, playing, busy, skip, toggle } = useAmbience();
  const plain = "flex size-9 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 disabled:cursor-default disabled:opacity-40";
  return (
    <section
      aria-label="Ambience"
      className={cn("swift-ambience swift-panel-ambience relative flex h-32 min-w-0 items-center justify-between gap-3 overflow-hidden rounded-[22px] py-4 pl-6 pr-4", className)}
    >
      <div className="relative flex min-w-0 flex-col">
        <p className="truncate font-garamond text-[22px] font-medium leading-7 text-white" aria-live="polite">
          {track?.title ?? "No music yet"}
        </p>
        {count ? <p className="font-rounded text-[13px] text-white/70">Sound {index + 1} of {count}</p> : null}
        <div className="-ml-2 mt-2.5 flex items-center gap-2">
          <button type="button" aria-label="Previous sound" disabled={busy || count < 2} onClick={() => skip(-1)} className={plain}>
            <SkipBack className="size-4" fill="currentColor" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            disabled={busy || !track}
            onClick={toggle}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-white text-[#0a0a0a] transition-transform active:scale-[0.94] disabled:cursor-default disabled:opacity-40"
          >
            {playing ? <Pause className="size-4" fill="currentColor" aria-hidden /> : <Play className="ml-0.5 size-4" fill="currentColor" aria-hidden />}
          </button>
          <button type="button" aria-label="Next sound" disabled={busy || count < 2} onClick={() => skip(1)} className={plain}>
            <SkipForward className="size-4" fill="currentColor" aria-hidden />
          </button>
        </div>
      </div>
      <Vinyl spinning={playing} className="relative size-[100px]" />
    </section>
  );
}

/* ---------- On this day ---------- */

/** One photo from this date in past years (or, until there are any, from your latest stories). Opens the story. */
export function PanelOnThisDay({ className }: { className?: string }) {
  const { photos, useRecent, loading } = useOnThisDayPhotos();
  const navigate = useNavigate();
  const first = photos[0];
  const heading = useRecent ? "From your stories" : "On this day";
  if (!loading && !first) {
    return (
      <section aria-label="On this day" className={cn("swift-card swift-panel-card flex min-w-0 flex-col gap-2", className)}>
        <WidgetLabel>On this day</WidgetLabel>
        <WidgetNote>Photos you add to your stories will come back here on the same day in years to come.</WidgetNote>
      </section>
    );
  }
  return (
    <section aria-label={heading} className={cn("relative isolate h-[200px] min-w-0 overflow-hidden rounded-[22px] bg-fill-neutral-weak", className)}>
      {loading || !first ? (
        <Skeleton className="absolute inset-0 rounded-none" />
      ) : (
        <button
          type="button"
          onClick={() => navigate(storyDestination(first.memory))}
          className="absolute inset-0 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
        >
          <SignedPhoto file={first.file} memoryId={first.memory._id} className="pointer-events-none absolute inset-0 size-full object-cover" />
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[120px] bg-gradient-to-t from-[rgba(10,10,10,0.8)] to-transparent" />
          <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 px-6 pb-5">
            <WidgetLabel className="text-white">
              {heading} · {dayjs(first.memory.created_at).format(useRecent ? "D MMM" : "YYYY")}
            </WidgetLabel>
            <span className="line-clamp-2 font-garamond text-[26px] font-medium leading-8 text-white">{first.memory.title || "Untitled story"}</span>
          </span>
        </button>
      )}
    </section>
  );
}
