import { useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import dayjs from "dayjs";
import { ChevronRight, Pause, Play, Plus, Settings, SkipBack, SkipForward, UserPlus } from "lucide-react";
import sun from "@/assets/fluent-3d/sun.png";
import moon from "@/assets/fluent-3d/crescent_moon.png";
import sunCloud from "@/assets/fluent-3d/sun_behind_cloud.png";
import cloud from "@/assets/fluent-3d/cloud.png";
import fog from "@/assets/fluent-3d/fog.png";
import cloudRain from "@/assets/fluent-3d/cloud_with_rain.png";
import cloudSnow from "@/assets/fluent-3d/cloud_with_snow.png";
import cloudStorm from "@/assets/fluent-3d/cloud_with_lightning_and_rain.png";
import umbrella from "@/assets/fluent-3d/umbrella.png";
import lightBulb from "@/assets/fluent-3d/light_bulb.png";
import { useModal } from "@/hooks/use-modal";
import { getPromptAccent } from "@/pages/dashboard/overview/sections/prompt-accent";
import type { IResponse } from "@/api/interface";
import { useInsights } from "@/features/insights/use-insights";
import { storyDestination } from "@/lib/story-destination";
import { Skeleton } from "@/components/ui/skeleton";
import type { IMemory } from "@/utility/interface";
import { cn } from "@/utility";
import { WidgetLabel, WidgetNote } from "../home/widget";
import { SignedPhoto, Vinyl } from "../home/widgets";
import { SwipeDots, SwipeTrack, type SwipeTrackHandle } from "../home/swipe-track";
import { describeWeather, storiesBetween, useAmbience, useNow, useOnThisDayPhotos, useWeather } from "../home/widget-data";

type Page<T> = IResponse<{ docs?: T[] }>;

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/* ---------- Card parts ---------- */

/*
 * The panel's cards share one build, after the reference's: a big plain headline, a muted line under
 * it, one picture that is the data itself, and at most one button. Colours come from the theme, so
 * they sit right in plain light, light sky, dark and deep sky; only the data wears colour.
 */
function CardHeadline({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="font-rounded text-[32px] font-semibold leading-9 tracking-[-0.02em] text-[var(--swift-text)]">
      {children}
    </h2>
  );
}

function CardLine({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mt-1 font-rounded text-[15px] leading-5 text-[var(--swift-text-muted)]", className)}>{children}</p>;
}

/** A small 3D object that names what the card is about. */
function CardObject({ src, className }: { src: string; className?: string }) {
  return <img src={src} alt="" aria-hidden draggable={false} className={cn("swift-card-object pointer-events-none size-14 shrink-0 select-none", className)} />;
}

const pill =
  "flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full px-5 font-rounded text-[15px] font-semibold transition-[background-color,transform,opacity] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--swift-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent";
const pillSolid = cn(pill, "bg-[var(--swift-text)] text-[var(--swift-on-text)] hover:opacity-90");
const pillSoft = cn(pill, "bg-[var(--swift-soft)] text-[var(--swift-text)] hover:bg-[var(--swift-soft-hover)]");

/* ---------- This week ---------- */

/**
 * How many days this week have a story, as seven pages: written days are filled-in paper, today waits
 * with a dashed outline and a plus, the days ahead are blank. Today's page and the button both write.
 */
export function PanelCalendar({ className }: { className?: string }) {
  const now = useNow();
  const today = dayjs(now);
  const { open } = useModal();
  // Weeks start on Monday.
  const weekStart = today.startOf("day").subtract((today.day() + 6) % 7, "day");
  const weekKey = weekStart.format("YYYY-MM-DD");
  const { data } = useSWR<Page<IMemory>>(storiesBetween(weekStart, weekStart.add(7, "day"), 100));
  const storyDays = useMemo(
    () => new Set((data?.data?.docs ?? []).map((story) => dayjs(story.created_at).format("YYYY-MM-DD"))),
    [data],
  );
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => dayjs(weekKey).add(i, "day")), [weekKey]);
  const written = days.filter((day) => storyDays.has(day.format("YYYY-MM-DD"))).length;
  const wroteToday = storyDays.has(today.format("YYYY-MM-DD"));
  const write = () => open("create-memory");

  return (
    <section aria-labelledby="swift-b-week" className={cn("swift-card swift-panel-card flex min-w-0 flex-col", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <CardHeadline id="swift-b-week">{written} of 7</CardHeadline>
          <CardLine>{wroteToday ? "Days with a story this week" : `${today.format("dddd")} is still blank`}</CardLine>
        </div>
        <button type="button" onClick={write} className={wroteToday ? pillSoft : pillSolid}>
          {wroteToday ? "Write more" : "Write today"}
        </button>
      </div>
      <ol aria-label="This week" className="mt-5 grid grid-cols-7 gap-1.5">
        {days.map((day, i) => {
          const isToday = day.isSame(today, "day");
          const hasStory = storyDays.has(day.format("YYYY-MM-DD"));
          const label = `${day.format("dddd, MMMM D")}${hasStory ? ", a story saved" : ""}`;
          return (
            <li key={day.format("YYYY-MM-DD")} aria-current={isToday ? "date" : undefined} className="flex flex-col items-center gap-1.5">
              {isToday && !hasStory ? (
                <button type="button" onClick={write} aria-label={`${label}. Write a story`} className="swift-week-page swift-week-page-today">
                  <Plus className="size-4" strokeWidth={2.4} aria-hidden />
                </button>
              ) : (
                <span role="img" aria-label={label} className={cn("swift-week-page", hasStory ? "swift-week-page-written" : day.isBefore(today, "day") ? "swift-week-page-missed" : "swift-week-page-ahead")}>
                  {hasStory ? (
                    <span aria-hidden className="flex w-full flex-col gap-[3px] px-2">
                      <span className="h-[2px] w-full rounded-full bg-current" />
                      <span className="h-[2px] w-4/5 rounded-full bg-current" />
                      <span className="h-[2px] w-3/5 rounded-full bg-current" />
                    </span>
                  ) : null}
                </span>
              )}
              <span aria-hidden className={cn("font-rounded text-[13px] leading-4 tabular-nums", isToday ? "font-semibold text-[var(--swift-text)]" : "text-[var(--swift-text-muted)]")}>
                {WEEKDAYS[i]}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---------- Weather ---------- */

const RAINY = 50;

function weatherObject(code: number, day: boolean, rainAhead: boolean) {
  if (code >= 95) return cloudStorm;
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return cloudSnow;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return cloudRain;
  if (rainAhead) return umbrella;
  if (code >= 45 && code <= 48) return fog;
  if (code === 3) return cloud;
  if (code >= 1) return sunCloud;
  return day ? sun : moon;
}

/** "Dry" or what's falling, when that changes, and the next eight hours of rain as bars. */
export function PanelWeather({ className }: { className?: string }) {
  const { place, weather, isLoading } = useWeather();
  const look = weather ? describeWeather(weather.code, weather.day) : null;
  const hours = weather?.hours ?? [];
  const wetNow = !!weather && ((weather.code >= 51 && weather.code <= 67) || weather.code >= 71);
  const nextDry = hours.find((hour, i) => i > 0 && hour.chance < RAINY);
  const nextRain = hours.find((hour) => hour.chance >= RAINY);
  const headline = !weather ? "Weather" : wetNow ? look?.text : nextRain ? look?.text : "Dry";
  const line = !weather
    ? isLoading
      ? ""
      : "Add your city to your profile to see the weather."
    : wetNow
      ? nextDry
        ? `Dry by ${nextDry.time}`
        : "For the next few hours"
      : nextRain
        ? `Rain likely at ${nextRain.time}`
        : hours.length
          ? `No rain until ${hours[hours.length - 1].time}`
          : look?.text;

  return (
    <section
      aria-labelledby="swift-b-weather"
      title={weather ? `${weather.place}: ${look?.text}, H ${weather.high}° L ${weather.low}°, humidity ${weather.humidity}%` : place || undefined}
      className={cn("swift-card swift-panel-card flex min-w-0 flex-col", className)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {isLoading && !weather ? (
            <Skeleton className="h-9 w-28" />
          ) : (
            <CardHeadline id="swift-b-weather">
              {headline}
              {weather ? <span className="ml-2 font-normal text-[var(--swift-text-muted)]">{weather.temp}°</span> : null}
            </CardHeadline>
          )}
          <CardLine>{line}</CardLine>
        </div>
        {weather ? <CardObject src={weatherObject(weather.code, weather.day, !!nextRain && !wetNow)} className="-mr-1 -mt-1" /> : null}
      </div>
      {hours.length ? (
        <div className="mt-4" aria-label={`Chance of rain: ${hours.map((hour) => `${hour.time} ${hour.chance}%`).join(", ")}`} role="img">
          <div aria-hidden className="grid h-9 grid-cols-8 items-end gap-1.5">
            {hours.map((hour, i) => (
              <span
                key={hour.time}
                className={cn("swift-rain-bar", hour.chance >= RAINY && "swift-rain-bar-wet")}
                style={{ height: `${Math.max(16, hour.chance)}%`, ["--d" as string]: `${i * 35}ms` }}
              />
            ))}
          </div>
          <div aria-hidden className="relative mt-2 h-px bg-[var(--swift-card-line)]">
            <span className="absolute -top-[3px] left-[calc(100%/16-3.5px)] size-[7px] rounded-full bg-[var(--swift-text)]" />
          </div>
          <div aria-hidden className="mt-2 grid grid-cols-8 gap-1.5 text-center font-rounded text-[12px] tabular-nums text-[var(--swift-text-muted)]">
            {hours.map((hour, i) => (
              <span key={hour.time} className={cn(i === 0 && "font-semibold text-[var(--swift-text)]")}>
                {i === 0 ? "Now" : i % 2 === 0 ? hour.time.slice(0, 2) : ""}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

/* ---------- Insight ---------- */

/** Only the insight's key phrase in italic, in the theme's accent; the rest stays plain. */
function InsightTitle({ text }: { text: string }) {
  const accent = getPromptAccent(text);
  if (!accent) return <>{text}</>;
  return (
    <>
      {text.slice(0, accent.start)}
      <i className="text-[var(--swift-accent-text)]">{text.slice(accent.start, accent.end)}</i>
      {text.slice(accent.end)}
    </>
  );
}

/** A fanned stack of little pages, one per story the insight comes from (up to five). */
function SourcePages({ count }: { count: number }) {
  const shown = Math.min(5, Math.max(1, count));
  return (
    <span aria-hidden className="flex items-center">
      {Array.from({ length: shown }, (_, i) => (
        <span key={i} className="swift-source-page" style={{ rotate: `${(i - (shown - 1) / 2) * 7}deg`, marginLeft: i ? -8 : 0, zIndex: shown - i }} />
      ))}
    </span>
  );
}

/**
 * The newest insight. The whole card opens it; "All insights" opens the Insights page. The stack of
 * pages and the count say how many stories it comes from.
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
      className={cn("swift-card swift-panel-card relative isolate flex min-w-0 flex-col", insight && "transition-transform active:scale-[0.99]", className)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <CardHeadline id="swift-b-insight">
            {insight ? `${insight.source_count} ${insight.source_count === 1 ? "story" : "stories"}` : "Insight"}
          </CardHeadline>
          <CardLine className="flex items-center gap-2">
            {insight ? (
              <>
                <SourcePages count={insight.source_count} />
                {insight.status === "established" ? "A pattern in your stories" : "A pattern taking shape"}
              </>
            ) : null}
          </CardLine>
        </div>
        <CardObject src={lightBulb} className="-mr-1 -mt-1" />
      </div>
      {isLoading ? (
        <Skeleton className="mt-4 h-16 w-full" />
      ) : insight ? (
        <button
          type="button"
          onClick={openInsight}
          className="mt-4 cursor-pointer text-left font-garamond text-[22px] font-normal leading-7 text-[var(--swift-text)] outline-none after:absolute after:inset-0 after:rounded-[22px] focus-visible:after:ring-2 focus-visible:after:ring-[var(--swift-text)]"
        >
          <span className="line-clamp-3">
            <InsightTitle text={insight.title} />
          </span>
        </button>
      ) : (
        <p className="mt-4 font-garamond text-[22px] leading-7 text-[var(--swift-text)]">
          {list?.generating ? "Finding patterns in your stories…" : "Insights appear once you’ve shared a few stories."}
        </p>
      )}
      <div className="relative z-10 mt-5 flex">
        <button type="button" onClick={() => navigate("/insights")} className={pillSoft}>
          All insights
          <ChevronRight className="-mr-1 size-4" strokeWidth={2.2} aria-hidden />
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
