import { useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useSWR from "swr";
import dayjs from "dayjs";
import { ChevronRight, Pause, Play, Settings, SkipBack, SkipForward, UserPlus } from "lucide-react";
import lightBulb from "@/assets/fluent-3d/light_bulb.png";
import { useModal } from "@/hooks/use-modal";
import { getPromptAccent } from "@/pages/dashboard/overview/sections/prompt-accent";
import type { IResponse } from "@/api/interface";
import { useInsights } from "@/features/insights/use-insights";
import { storyDestination } from "@/lib/story-destination";
import { Skeleton } from "@/components/ui/skeleton";
import type { IMemory } from "@/utility/interface";
import { cn } from "@/utility";
import { useTheme } from "@/contexts/theme";
import type { ThemePreference } from "@/lib/theme";
import { themeOptions } from "@/components/theme-options";
import { ThemeScreen } from "@/components/theme-screen";
import { layoutIcons } from "@/components/layout-icons";
import { layoutOptions, setLayoutMode, useLayoutChoice } from "@/hooks/use-layout-mode";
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

/**
 * The newest insight, in the theme's card. A small line says how many stories it comes from, the
 * insight follows, and "All insights" opens the Insights page. The whole card opens the insight.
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
      <header className="flex min-w-0 items-center gap-1.5">
        <img src={lightBulb} alt="" aria-hidden draggable={false} className="pointer-events-none size-5 shrink-0 select-none" />
        <h2 id="swift-b-insight" className="min-w-0 truncate font-rounded text-[13px] font-medium leading-5 text-[var(--swift-text-muted)]">
          Insight
          {insight ? (
            // An explicit space: the translation compiler drops a bare one between two values.
            <span className="swift-insight-count">
              {" "}
              · {insight.source_count}{" "}
              {insight.source_count === 1 ? "story" : "stories"}
            </span>
          ) : null}
        </h2>
      </header>
      {isLoading ? (
        <Skeleton className="mt-3 h-12 w-full" />
      ) : insight ? (
        <button
          type="button"
          onClick={openInsight}
          className="mt-2 cursor-pointer text-left font-garamond text-[19px] font-normal leading-6 text-[var(--swift-text)] outline-none after:absolute after:inset-0 after:rounded-[22px] focus-visible:after:ring-2 focus-visible:after:ring-[var(--swift-text)]"
        >
          <span className="line-clamp-3">
            <InsightTitle text={insight.title} />
          </span>
        </button>
      ) : (
        <p className="mt-2 font-garamond text-[19px] leading-6 text-[var(--swift-text)]">
          {list?.generating ? "Finding patterns in your stories…" : "Insights appear once you’ve shared a few stories."}
        </p>
      )}
      <button
        type="button"
        onClick={() => navigate("/insights")}
        className="relative z-10 -ml-2.5 mt-2 flex h-8 w-fit cursor-pointer items-center gap-0.5 rounded-full px-2.5 font-rounded text-[13px] font-medium text-[var(--swift-text-muted)] transition-[background-color,color,transform] hover:bg-[var(--swift-soft)] hover:text-[var(--swift-text)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--swift-text)]"
      >
        All insights
        <ChevronRight className="size-3.5" strokeWidth={2.2} aria-hidden />
      </button>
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
                  {/* Always from your stories, so only the date; the heading stays the section's name. */}
                  <WidgetLabel className="text-white/75">{dayjs(memory.created_at).format(useRecent ? "D MMM" : "D MMM YYYY")}</WidgetLabel>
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

/* ---------- Appearance (Swift B trial) ---------- */

/**
 * The theme and layout, out of the profile menu and into the widgets, to try whether the profile
 * picture can go straight to Settings. The same pictures and choices as the profile menu.
 */
export function PanelAppearance({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const layout = useLayoutChoice();
  return (
    <section aria-labelledby="swift-b-appearance" className={cn("swift-card swift-panel-card flex min-w-0 flex-col gap-3 !px-3 !py-4", className)}>
      <WidgetLabel id="swift-b-appearance" className="px-1">Appearance</WidgetLabel>
      <div role="radiogroup" aria-labelledby="swift-b-appearance" className="flex gap-1">
        {themeOptions.map(({ value, label }) => {
          const selected = theme === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              data-state={selected ? "checked" : "unchecked"}
              onClick={() => setTheme(value as ThemePreference)}
              className="group/tile flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1.5 rounded-xl p-1 outline-none focus-visible:ring-2 focus-visible:ring-[var(--swift-text)]"
            >
              <ThemeScreen theme={value} className="h-10" />
              <span className="font-rounded text-[12px] leading-4 text-[var(--swift-text-muted)] group-data-[state=checked]/tile:font-semibold group-data-[state=checked]/tile:text-[var(--swift-text)]">
                {label}
              </span>
            </button>
          );
        })}
      </div>
      <div role="radiogroup" aria-label="Layout" className="flex gap-1 rounded-xl bg-[var(--swift-soft)] p-1">
        {layoutOptions.map(({ value, label }) => {
          const Icon = layoutIcons[value];
          const selected = layout === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setLayoutMode(value)}
              className={cn(
                "flex h-8 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg font-rounded text-[13px] font-medium text-[var(--swift-text-muted)] outline-none transition-colors hover:text-[var(--swift-text)] focus-visible:ring-2 focus-visible:ring-[var(--swift-text)]",
                selected && "bg-[var(--swift-card)] text-[var(--swift-text)] shadow-sm",
              )}
            >
              <Icon aria-hidden className="size-3.5" strokeWidth={1.8} />
              {label}
            </button>
          );
        })}
      </div>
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
    { label: "Invite friends", Icon: UserPlus, tone: "text-[#ff7a2f]", onClick: () => open("invite-friends") },
    { label: "Settings", Icon: Settings, tone: "text-[var(--swift-text-muted)]", onClick: () => navigate("/settings") },
  ];
  return (
    <nav aria-label="Shortcuts" className={cn("swift-card swift-panel-card swift-card-rows flex min-w-0 flex-col !p-0", className)}>
      {rows.map(({ label, Icon, tone, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          className="flex min-h-[52px] w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left outline-none transition-colors first:rounded-t-[inherit] last:rounded-b-[inherit] hover:bg-[var(--swift-soft)] focus-visible:bg-[var(--swift-soft)]"
        >
          {/* The icon sits straight on the card, in its own colour, without a filled tile. */}
          <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center", tone)}>
            <Icon className="size-[22px]" strokeWidth={2} />
          </span>
          <span className="min-w-0 flex-1 font-rounded text-[16px] font-semibold leading-5 text-[var(--swift-text)]">{label}</span>
          <ChevronRight aria-hidden className="size-4 shrink-0 text-[var(--swift-text-muted)] opacity-70" strokeWidth={2.4} />
        </button>
      ))}
    </nav>
  );
}
