import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import dayjs from "dayjs";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import type { IResponse } from "@/api/interface";
import { useInsights } from "@/features/insights/use-insights";
import { storyDestination } from "@/lib/story-destination";
import { Skeleton } from "@/components/ui/skeleton";
import type { IMemory } from "@/utility/interface";
import { cn } from "@/utility";
import { WidgetLabel, WidgetNote } from "../home/widget";
import { AccentedTitle, SignedPhoto, Vinyl } from "../home/widgets";
import { SwipeDots, SwipeTrack, type SwipeTrackHandle } from "../home/swipe-track";
import { describeWeather, placeName, storiesBetween, useAmbience, useNow, useOnThisDayPhotos, useWeather } from "../home/widget-data";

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
  const zoneLabel = useMemo(placeName, []);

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
          <time dateTime={now.toISOString()} className="block font-rounded text-[28px] font-normal leading-9 tabular-nums text-[var(--swift-text)]">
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
                // Today is a quiet tint, not a solid block of brand orange.
                isToday ? "bg-[rgba(253,102,26,0.14)] text-[var(--swift-accent-text)]" : "text-[var(--swift-text)]",
              )}
            >
              <span aria-hidden className={cn("font-azeret text-[11px] leading-4", isToday ? "text-[var(--swift-accent-text)]" : "text-[var(--swift-text-muted)]")}>
                {WEEKDAYS[i]}
              </span>
              <span aria-hidden className={cn("font-rounded text-[18px] leading-6 tabular-nums", isToday ? "font-semibold" : "font-normal")}>{day.date()}</span>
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

/** The newest insight, which opens on its own, and a way to all of them. */
export function PanelInsight({ className }: { className?: string }) {
  const { list, isLoading } = useInsights();
  const navigate = useNavigate();
  const insight = list?.insights?.[0];

  return (
    <section aria-labelledby="swift-b-insight" className={cn("swift-insight flex min-w-0 flex-col items-start rounded-[22px] p-6", className)}>
      <WidgetLabel id="swift-b-insight" className="text-[#424242]">
        Insight
      </WidgetLabel>
      {isLoading ? (
        <Skeleton className="mt-4 h-16 w-full bg-black/5" />
      ) : insight ? (
        <button
          type="button"
          onClick={() => navigate("/insights", { state: { section: "insights", history: [{ kind: "insight", insight }] } })}
          className="mt-3 line-clamp-4 cursor-pointer rounded-md text-left font-garamond text-[26px] font-normal leading-8 text-[#0a0a0a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a0a0a]"
        >
          <AccentedTitle text={insight.title} />
        </button>
      ) : (
        <p className="mt-3 font-garamond text-[22px] leading-7 text-[#0a0a0a]">
          {list?.generating ? "Finding patterns in your stories…" : "Insights appear once you’ve shared a few stories."}
        </p>
      )}
      <button
        type="button"
        onClick={() => navigate("/insights")}
        className="mt-5 flex h-10 cursor-pointer items-center rounded-full bg-[rgba(10,10,10,0.06)] px-4 font-rounded text-[15px] font-semibold text-[#0a0a0a] transition-[background-color,transform] hover:bg-[rgba(10,10,10,0.1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a0a0a]"
      >
        All insights
      </button>
    </section>
  );
}

/* ---------- Ambience ---------- */

export function PanelAmbience({ className }: { className?: string }) {
  const { track, count, playing, busy, skip, toggle } = useAmbience();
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
        <div className="-ml-2 mt-3 flex items-center gap-2">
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

/** Up to three photos from this date in past years (or, until there are any, your latest stories). Swipe between them; each opens its story. */
export function PanelOnThisDay({ className }: { className?: string }) {
  const { photos: all, useRecent, loading } = useOnThisDayPhotos();
  const photos = all.slice(0, 3);
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const track = useRef<SwipeTrackHandle>(null);
  const heading = useRecent ? "From your stories" : "On this day";
  if (!loading && !photos.length) {
    return (
      <section aria-label="On this day" className={cn("swift-card swift-panel-card flex min-w-0 flex-col gap-2", className)}>
        <WidgetLabel>On this day</WidgetLabel>
        <WidgetNote>Photos you add to your stories will come back here on the same day in years to come.</WidgetNote>
      </section>
    );
  }
  return (
    <section aria-label={heading} className={cn("relative isolate h-[260px] min-w-0 overflow-hidden rounded-[22px] bg-fill-neutral-weak", className)}>
      {loading ? (
        <Skeleton className="absolute inset-0 rounded-none" />
      ) : (
        <>
          <SwipeTrack
            ref={track}
            label={`${heading}, photos`}
            onIndex={setIndex}
            className="absolute inset-0"
            slides={photos.map(({ memory, file }) => (
              <button
                key={`${memory._id}:${file._id}`}
                type="button"
                onClick={() => navigate(storyDestination(memory))}
                className="absolute inset-0 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
              >
                <SignedPhoto file={file} memoryId={memory._id} className="pointer-events-none absolute inset-0 size-full object-cover" />
                <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[130px] bg-gradient-to-t from-[rgba(10,10,10,0.8)] to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 px-6 pb-5 pr-20">
                  <WidgetLabel className="text-white">
                    {heading} · {dayjs(memory.created_at).format(useRecent ? "D MMM" : "YYYY")}
                  </WidgetLabel>
                  <span className="line-clamp-2 font-garamond text-[26px] font-medium leading-8 text-white">{memory.title || "Untitled story"}</span>
                </span>
              </button>
            ))}
          />
          <SwipeDots
            count={photos.length}
            index={Math.min(index, photos.length - 1)}
            onGo={(to) => track.current?.go(to)}
            tone="light"
            className="absolute bottom-6 right-6 z-10"
          />
        </>
      )}
    </section>
  );
}
