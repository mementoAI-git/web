import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import dayjs from "dayjs";
import { ChevronRight, Pause, Play, Settings, SkipBack, SkipForward, UserPlus } from "lucide-react";
import { useModal } from "@/hooks/use-modal";
import { getPromptAccent } from "@/pages/dashboard/overview/sections/prompt-accent";
import type { IResponse } from "@/api/interface";
import { useInsights } from "@/features/insights/use-insights";
import { storyDestination } from "@/lib/story-destination";
import { Skeleton } from "@/components/ui/skeleton";
import type { IMemory } from "@/utility/interface";
import { cn } from "@/utility";
import { DISCORD_URL, X_URL } from "@/utility/community-links";
import { WidgetLabel, WidgetNote } from "../home/widget";
import { SignedPhoto, Vinyl } from "../home/widgets";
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
          <WidgetLabel id="swift-b-calendar" className="text-[var(--text-success-strong)]">
            {today.format("dddd")}
          </WidgetLabel>
          <p className="mt-1 font-garamond text-[56px] leading-[56px] tracking-[-0.02em] text-[var(--swift-text)]">{today.date()}</p>
        </div>
        <div className="shrink-0 text-right">
          <time dateTime={now.toISOString()} className="block font-rounded text-[22px] font-normal leading-7 tabular-nums text-[var(--swift-text-body)]">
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
                // Today is a quiet neutral tint; green marks the days with stories.
                // Days already gone step back, so the eye lands on today and the days ahead.
                isToday ? "bg-[var(--swift-soft)] text-[var(--swift-text)]" : day.isBefore(today, "day") ? "text-[var(--swift-text)] opacity-50" : "text-[var(--swift-text)]",
              )}
            >
              <span aria-hidden className={cn("font-azeret text-[11px] leading-4", isToday ? "text-[var(--swift-text)]" : "text-[var(--swift-text-muted)]")}>
                {WEEKDAYS[i]}
              </span>
              <span aria-hidden className={cn("font-rounded text-[18px] leading-6 tabular-nums", isToday ? "font-semibold" : "font-normal")}>{day.date()}</span>
              {hasStory ? <span aria-hidden className="absolute bottom-0.5 size-1 rounded-full bg-[var(--text-success-strong)]" /> : null}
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
      className={cn("swift-weather-card relative isolate flex min-w-0 items-center justify-between gap-4 overflow-hidden rounded-[22px] px-6 py-5 text-white", className)}
    >
      <div className="min-w-0">
        <WidgetLabel id="swift-b-weather" className="truncate text-white/75">
          {weather?.place ?? (place || "Weather")}
        </WidgetLabel>
        <p className="mt-1.5 truncate font-rounded text-[15px] leading-5 text-white/85" title={weather ? `${look?.text}, humidity ${weather.humidity}%` : undefined}>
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

/** Only the insight's key phrase in italic brown, as on the reflection cards; the rest stays plain. */
function InsightTitle({ text }: { text: string }) {
  const accent = getPromptAccent(text);
  if (!accent) return <>{text}</>;
  return (
    <>
      {text.slice(0, accent.start)}
      <i className="text-[#B44A0C]">{text.slice(accent.start, accent.end)}</i>
      {text.slice(accent.end)}
    </>
  );
}

/**
 * The newest insight. The whole card opens it; "All insights", set apart below a hairline, opens the
 * Insights page. The badge says how many stories it comes from.
 */
export function PanelInsight({ className }: { className?: string }) {
  const { list, isLoading } = useInsights();
  const navigate = useNavigate();
  const insight = list?.insights?.[0];
  const openInsight = () =>
    insight && navigate("/insights", { state: { section: "insights", history: [{ kind: "insight", insight }] } });

  return (
    <section
      aria-labelledby="swift-b-insight"
      className={cn("swift-insight swift-insight-b relative isolate flex min-w-0 flex-col rounded-[22px] p-6 pb-4", insight && "transition-transform active:scale-[0.99]", className)}
    >
      <header className="flex items-center justify-between gap-3">
        <WidgetLabel id="swift-b-insight" className="text-[rgba(10,10,10,0.55)]">
          Insight
        </WidgetLabel>
        {insight ? (
          <span className="rounded-full bg-[rgba(10,10,10,0.06)] px-2.5 py-0.5 font-rounded text-[12px] font-medium text-[rgba(10,10,10,0.6)]">
            {insight.source_count} {insight.source_count === 1 ? "story" : "stories"}
          </span>
        ) : null}
      </header>
      {isLoading ? (
        <Skeleton className="mt-4 h-16 w-full bg-black/5" />
      ) : insight ? (
        <button
          type="button"
          onClick={openInsight}
          className="mt-3 cursor-pointer text-left font-garamond text-[26px] font-normal leading-8 text-[#0a0a0a] outline-none after:absolute after:inset-0 after:rounded-[22px] focus-visible:after:ring-2 focus-visible:after:ring-[#0a0a0a]"
        >
          <span className="line-clamp-4">
            <InsightTitle text={insight.title} />
          </span>
        </button>
      ) : (
        <p className="mt-3 font-garamond text-[22px] leading-7 text-[#0a0a0a]">
          {list?.generating ? "Finding patterns in your stories…" : "Insights appear once you’ve shared a few stories."}
        </p>
      )}
      <div className="relative z-10 mt-5 flex justify-end border-t border-black/10 pt-3">
        <button
          type="button"
          onClick={() => navigate("/insights")}
          className="flex h-10 cursor-pointer items-center gap-1 rounded-full px-3 font-rounded text-[15px] font-medium text-[rgba(10,10,10,0.7)] transition-[background-color,color,transform] hover:text-[#0a0a0a] hover:bg-[rgba(10,10,10,0.06)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0a0a0a]"
        >
          All insights
          <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
        </button>
      </div>
    </section>
  );
}

/* ---------- Ambience ---------- */

export function PanelAmbience({ className }: { className?: string }) {
  const { track, count, playing, busy, skip, toggle } = useAmbience();
  const plain = "flex size-9 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-default disabled:opacity-40";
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
                  <WidgetLabel className="text-white/75">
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

/**
 * Two things that used to sit two taps away behind the profile: inviting friends and Settings. A
 * grouped list as in iOS Settings, each row with its coloured icon tile and a chevron.
 */
export function PanelShortcuts({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { open } = useModal();
  const rows = [
    { label: "Invite friends", detail: "Share Memento with people you love", Icon: UserPlus, tile: "bg-[#ff7a2f]", onClick: () => open("invite-friends") },
    { label: "Settings", detail: "Account, privacy and your Memento", Icon: Settings, tile: "bg-[#8e8e93]", onClick: () => navigate("/settings") },
  ];
  return (
    <nav aria-label="Shortcuts" className={cn("swift-card swift-panel-card swift-card-rows flex min-w-0 flex-col !p-0", className)}>
      {rows.map(({ label, detail, Icon, tile, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          className="flex min-h-[64px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left outline-none transition-colors first:rounded-t-[inherit] last:rounded-b-[inherit] hover:bg-[var(--swift-soft)] focus-visible:bg-[var(--swift-soft)]"
        >
          <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-[9px] text-white", tile)}>
            <Icon className="size-[18px]" strokeWidth={2} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="font-rounded text-[16px] font-semibold leading-5 text-[var(--swift-text)]">{label}</span>
            <span className="truncate font-rounded text-[13px] leading-[18px] text-[var(--swift-text-muted)]">{detail}</span>
          </span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-[var(--swift-text-muted)] opacity-70" strokeWidth={2.4} />
        </button>
      ))}
    </nav>
  );
}

/** Help and community, at the foot of the panel: quiet links. Contact us opens its dialog; the rest open outside. */
export function PanelHelpLinks({ className }: { className?: string }) {
  const { open } = useModal();
  const linkClass =
    "cursor-pointer rounded font-rounded text-[13px] leading-[18px] text-[var(--swift-text-muted)] transition-colors hover:text-[var(--swift-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong";
  const links = [
    { label: "Follow us on X", href: X_URL },
    { label: "Join the community", href: DISCORD_URL },
  ];
  return (
    <nav aria-label="Help and community" className={cn("flex flex-wrap justify-center gap-x-4 gap-y-1 px-4 pb-2", className)}>
      <button type="button" onClick={() => open("contact-us")} className={linkClass}>
        Contact us
      </button>
      {links.map(({ label, href }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {label}
        </a>
      ))}
    </nav>
  );
}
