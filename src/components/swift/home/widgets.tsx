import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useSWR, { mutate } from "swr";
import dayjs from "dayjs";
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Loader2,
  Moon,
  Pause,
  Play,
  SkipBack,
  Shuffle,
  SkipForward,
  Square,
  Sun,
} from "lucide-react";
import endpoint from "@/api/endpoint";
import { fetcher } from "@/api/fetcher";
import { reportFetcherError } from "@/api/report-fetcher-error";
import type { IResponse } from "@/api/interface";
import useFetcher from "@/hooks/use-fetcher";
import { useStore } from "@/hooks/use-store";
import { useBackgroundMusic } from "@/hooks/use-background-music";
import { useInsights } from "@/features/insights/use-insights";
import { useSignedMediaAccess } from "@/features/media/signed-media-access";
import { resolveExploreCatalog } from "@/features/explore/explore-catalog";
import ExploreCategoryImage from "@/features/explore/explore-category-image";
import { storyDestination } from "@/lib/story-destination";
import { requestSpokenAudio } from "@/features/speech/spoken-audio";
import { getPromptReplyCounts } from "@/pages/dashboard/overview/sections/prompt-reply-count";
import { getPromptAccent } from "@/pages/dashboard/overview/sections/prompt-accent";
import { avatarsForCard, createAvatarOrder, refreshAvatarOrder } from "@/pages/dashboard/overview/sections/reflection-avatars";
import { Skeleton } from "@/components/ui/skeleton";
import { inferMimeType, uploadMimeBaseType } from "@/utility/constant";
import type { DashboardPromptSlot, IFile, IMemory } from "@/utility/interface";
import { cn, getCategory } from "@/utility";
import { Widget, WidgetLabel, WidgetNote } from "./widget";
import { pickQuote } from "./quote";
import { SwipeDots, SwipeTrack, type SwipeTrackHandle } from "./swipe-track";

type Page<T> = IResponse<{ docs?: T[] }>;

const titleClass = "font-garamond font-medium tracking-[-0.005em] text-[var(--swift-text)]";

/** Photos a browser can draw; HEIC and HEIF only open in Safari, so they're left out. */
function isPhoto(file: IFile) {
  const type = uploadMimeBaseType(file.type || inferMimeType(file.name) || inferMimeType(file.url));
  return type.startsWith("image/") && !/hei[cf]/.test(type);
}

/** Your stories' photos, the first of each story before any seconds, so one album doesn't fill the strip. */
function photosOf(stories: IMemory[]) {
  const perStory = stories.map((memory) =>
    (memory.attachments ?? []).filter((file): file is IFile => typeof file === "object" && !!file && isPhoto(file)),
  );
  const rounds = Math.max(0, ...perStory.map((files) => files.length));
  return Array.from({ length: rounds }, (_, round) =>
    perStory.flatMap((files, i) => (files[round] ? [{ memory: stories[i], file: files[round] }] : [])),
  ).flat();
}

/** Your latest stories; the photo strip, the quote and the calendar share this one request. */
const latestStories = `${endpoint.stories}?page=1&limit=100`;

const storiesBetween = (from: dayjs.Dayjs, to: dayjs.Dayjs, limit = 50) =>
  `${endpoint.stories}?page=1&limit=${limit}&from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;

/* ---------- On this day ---------- */

const YEARS_BACK = 10;

function SignedPhoto({ file, memoryId, className }: { file: IFile; memoryId: string; className?: string }) {
  const { attachment, onError } = useSignedMediaAccess(file, undefined, { memoryId });
  return (
    <img
      src={attachment.url || attachment.thumbnail}
      alt=""
      className={className}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => void onError().catch(() => undefined)}
    />
  );
}

const photoArrow =
  "absolute top-1/2 z-10 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[rgba(10,10,10,0.55)] text-white backdrop-blur-sm transition-colors hover:bg-[rgba(10,10,10,0.7)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

/** Photos from this date in past years; until there are any, the latest photos from your stories. */
export function OnThisDayWidget({ className }: { className?: string }) {
  const today = dayjs().startOf("day");
  const { data: pastYears, isLoading } = useSWR(`swift:on-this-day:${today.format("YYYY-MM-DD")}`, async () => {
    const pages = await Promise.all(
      Array.from({ length: YEARS_BACK }, (_, index) => {
        const day = today.subtract(index + 1, "year");
        return fetcher<{ docs?: IMemory[] }>(storiesBetween(day, day.add(1, "day"))).catch(() => null);
      }),
    );
    return pages.flatMap((page) => page?.data?.docs ?? []);
  });
  const onThisDay = useMemo(() => photosOf(pastYears ?? []), [pastYears]);
  const useRecent = !isLoading && onThisDay.length === 0;
  const { data: recent, isLoading: recentLoading } = useSWR<Page<IMemory>>(useRecent ? latestStories : null);
  // A few featured photos, not the whole album.
  const photos = (useRecent ? photosOf(recent?.data?.docs ?? []) : onThisDay).slice(0, 4);
  const [index, setIndex] = useState(0);
  const track = useRef<SwipeTrackHandle>(null);
  const navigate = useNavigate();
  const loading = isLoading || (useRecent && recentLoading);
  const current = Math.min(index, Math.max(photos.length - 1, 0));
  const go = (to: number) => track.current?.go((to + photos.length) % photos.length);
  const heading = useRecent ? "From your stories" : "On this day";

  return (
    <section
      aria-label={heading}
      className={cn("swift-card relative isolate flex min-w-0 flex-col justify-end overflow-hidden !p-0", className)}
    >
      {loading ? <Skeleton className="absolute inset-0 rounded-none" /> : null}
      {photos.length ? (
        <>
          <SwipeTrack
            ref={track}
            label={`${heading}, photos`}
            onIndex={setIndex}
            className="absolute inset-0"
            slides={photos.map(({ memory, file }) => (
              <Fragment key={`${memory._id}:${file._id}`}>
                <SignedPhoto file={file} memoryId={memory._id} className="pointer-events-none absolute inset-0 size-full object-cover" />
                <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[124px] bg-gradient-to-t from-[rgba(10,10,10,0.85)] to-transparent" />
                <button
                  type="button"
                  onClick={() => navigate(storyDestination(memory))}
                  className="absolute inset-x-0 bottom-0 flex cursor-pointer flex-col gap-1.5 px-6 pb-[22px] pr-28 text-left"
                >
                  <WidgetLabel className="text-white">
                    {useRecent ? `${heading} · ${dayjs(memory.created_at).format("D MMM")}` : `${heading} · ${dayjs(memory.created_at).year()}`}
                  </WidgetLabel>
                  <span className="line-clamp-2 font-garamond text-[28px] font-medium leading-8 tracking-[-0.005em] text-white">
                    {memory.title || "Untitled story"}
                  </span>
                </button>
              </Fragment>
            ))}
          />
          {photos.length > 1 ? (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => go(current - 1)} className={cn(photoArrow, "left-3 max-sm:hidden")}>
                <ChevronLeft className="size-[18px]" strokeWidth={2} aria-hidden />
              </button>
              <button type="button" aria-label="Next photo" onClick={() => go(current + 1)} className={cn(photoArrow, "right-3 max-sm:hidden")}>
                <ChevronRight className="size-[18px]" strokeWidth={2} aria-hidden />
              </button>
              <SwipeDots count={photos.length} index={current} onGo={go} tone="light" className="absolute bottom-8 right-6 z-10" />
            </>
          ) : null}
        </>
      ) : !loading ? (
        <div className="flex flex-1 flex-col justify-between p-5 pt-[22px]">
          <WidgetLabel>On this day</WidgetLabel>
          <WidgetNote>Photos you add to your stories will come back here on the same day in years to come.</WidgetNote>
        </div>
      ) : null}
    </section>
  );
}

/* ---------- Today's reflection ---------- */

function slotText(row: DashboardPromptSlot) {
  return row.slot_kind === "ai" ? row.ai_prompt_text : row.prompt.title;
}

type ShuffleUsage = { used: number; remaining: number; resets_at: string };

const topicCatalog = resolveExploreCatalog(null).categories;

/** The question with its key phrase in the brand colour, as on the reflection cards everywhere else. */
function PromptText({ text }: { text: string }) {
  const accent = getPromptAccent(text);
  if (!accent) return <>{text}</>;
  return (
    <>
      {text.slice(0, accent.start)}
      <i className="font-medium text-text-brand-strong">{text.slice(accent.start, accent.end)}</i>
      {text.slice(accent.end)}
    </>
  );
}

/** The topic a question comes from, named as on the Topics page. */
function promptTopic(row: DashboardPromptSlot) {
  const category = row.slot_kind === "static" ? getCategory(row.prompt.category ?? "") : null;
  const label = topicCatalog.find((topic) => topic.slug === category?.slug)?.title || row.display_label || "Who I Am";
  return { label, voice: category?.slug === "people-i-love" };
}

/**
 * Today's three reflections: swipe between them. Shuffle spends one of the day's shuffles, as on the
 * other layouts, and brings the next one forward. Reply opens the one in view to answer.
 */
export function ReflectionWidget({ className }: { className?: string }) {
  const navigate = useNavigate();
  const shuffleUrl = `${endpoint.prompts}/shuffle`;
  const { data: shuffle, mutate: refreshShuffle } = useSWR(shuffleUrl);
  const { trigger: requestShuffle, isMutating: shuffling } = useFetcher(shuffleUrl);
  const usage = shuffle?.data as ShuffleUsage | undefined;
  const { data, isLoading } = useSWR(`${endpoint.prompts}?date_key=${encodeURIComponent(dayjs().format("YYYY-MM-DD"))}`);
  const [avatarOrder, setAvatarOrder] = useState(createAvatarOrder);
  const rows = (data?.data ?? []) as DashboardPromptSlot[];
  const counts = getPromptReplyCounts(rows);
  const offset = usage?.used ?? 0;
  // The day's order: each shuffle brings the next question to the front.
  const ordered = rows.map((_, i) => (i + offset) % rows.length);
  const [position, setPosition] = useState(0);
  const track = useRef<SwipeTrackHandle>(null);
  const index = ordered[Math.min(position, Math.max(ordered.length - 1, 0))] ?? 0;
  const row = rows[index];
  const count = counts[index];

  useEffect(() => {
    if (!usage?.resets_at) return;
    const wait = Math.max(1000, Date.parse(usage.resets_at) - Date.now() + 100);
    const timeout = window.setTimeout(() => void refreshShuffle().catch(() => undefined), wait);
    return () => window.clearTimeout(timeout);
  }, [usage?.resets_at, refreshShuffle]);

  const reshuffle = async () => {
    try {
      const response = await requestShuffle({});
      await refreshShuffle(response, { revalidate: false });
      if ((response?.data as { allowed?: boolean } | undefined)?.allowed) {
        track.current?.go(0);
        setAvatarOrder(refreshAvatarOrder);
      }
    } catch {
      // The request helper reports the error; the current question stays.
      void refreshShuffle().catch(() => undefined);
    }
  };

  const reply = () => {
    if (!row) return;
    const ai = row.slot_kind === "ai";
    navigate("/chat/reflection/new", {
      state: {
        reflectionEntry: {
          question: slotText(row),
          category: ai ? undefined : row.prompt.category,
          request: {
            prompt_type: ai ? "ai-generated" : "static",
            prompt_id: ai ? undefined : row.prompt._id,
            prompt_text: ai ? row.ai_prompt_text : undefined,
            reflection_day_key: row.reflection_day_key,
          },
        },
      },
    });
  };

  const left = usage?.remaining ?? 0;
  const shuffleHint = !usage ? "Shuffle" : left === 0 ? "Daily limit reached. Resets at midnight UTC." : `${left} ${left === 1 ? "shuffle" : "shuffles"} left today`;

  return (
    <Widget
      label="Today’s reflection"
      className={className}
      bodyClassName="justify-between gap-4 pt-3"
      labelAside={
        rows.length > 1 ? (
          <div className="-my-2 -mr-2 flex items-center gap-1">
            <span aria-hidden className="font-rounded text-xs text-[var(--swift-text-muted)]">
              {usage ? `${left} left` : ""}
            </span>
            <button
              type="button"
              aria-label={`Shuffle reflections. ${shuffleHint}`}
              title={shuffleHint}
              disabled={!usage || left === 0 || shuffling}
              onClick={() => void reshuffle()}
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[var(--swift-text)] transition-colors hover:bg-[var(--swift-soft)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--swift-text)] disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent"
            >
              <Shuffle className={cn("size-4", shuffling && "animate-pulse")} strokeWidth={1.9} aria-hidden />
            </button>
          </div>
        ) : null
      }
    >
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-2/3" />
        </div>
      ) : row ? (
        <>
          <div className="-mx-5 min-h-0 flex-1">
            <SwipeTrack
              ref={track}
              label="Today’s reflections"
              onIndex={setPosition}
              slides={ordered.map((i) => {
                const topic = promptTopic(rows[i]);
                return (
                  <div key={`${offset}:${i}`} className="flex h-full flex-col items-start gap-3 px-5">
                    <p className="line-clamp-5 font-garamond text-[24px] font-normal leading-[29px] text-[var(--swift-text)] sm:text-[26px] sm:leading-[32px]">
                      <PromptText text={slotText(rows[i])} />
                    </p>
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--swift-text)_8%,transparent)] px-[7px] py-0.5 font-rounded text-xs text-[var(--swift-text)]">
                      <span aria-hidden className={cn("size-[9px] shrink-0 rounded-full", topic.voice ? "bg-fill-overview-voice" : "bg-fill-warning-strong")} />
                      <span className="truncate">{topic.label}</span>
                    </span>
                  </div>
                );
              })}
            />
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={reply}
                className="h-11 cursor-pointer rounded-[10px] bg-[var(--swift-text)] px-[22px] font-rounded text-base font-semibold text-[var(--swift-on-text)] transition-transform active:scale-[0.97]"
              >
                Reply
              </button>
              <SwipeDots count={rows.length} index={Math.min(position, rows.length - 1)} onGo={(to) => track.current?.go(to)} />
            </div>
            {row.answered ? (
              <p className="swift-fit-tall-hide font-rounded text-xs text-[var(--swift-text-muted)]">You’ve already shared a reflection for this one today.</p>
            ) : typeof count === "number" ? (
              <div className="swift-fit-tall-hide flex items-center gap-2">
                <span className="flex">
                  {avatarsForCard(avatarOrder, index).map((face, i) => (
                    <img key={face} src={face} alt="" aria-hidden className={cn("size-7 rounded-full object-cover ring-2 ring-white", i > 0 && "-ml-2")} />
                  ))}
                </span>
                <span className="font-rounded text-xs text-[var(--swift-text-muted)]">
                  {count.toLocaleString("en-US")} {count === 1 ? "person has" : "people have"} answered this today
                </span>
              </div>
            ) : null}
          </div>
        </>
      ) : (
        <WidgetNote>Today’s reflection will be ready soon.</WidgetNote>
      )}
    </Widget>
  );
}

/* ---------- Insight ---------- */

/** The title with its defining phrase set in italic orange, as the design draws it. */
function AccentedTitle({ text }: { text: string }) {
  const accent = getPromptAccent(text);
  if (!accent) return <>{text}</>;
  return (
    <>
      {text.slice(0, accent.start)}
      <i className="font-normal text-[#B44A0C]">{text.slice(accent.start)}</i>
    </>
  );
}

export function InsightWidget({ className }: { className?: string }) {
  const { list, isLoading } = useInsights();
  const navigate = useNavigate();
  const insight = list?.insights?.[0];
  const open = () =>
    navigate("/insights", insight ? { state: { section: "insights", history: [{ kind: "insight", insight }] } } : undefined);

  return (
    <section
      aria-labelledby="swift-widget-insight"
      className={cn(
        "swift-insight relative flex min-w-0 flex-col overflow-hidden rounded-[20px] p-5 pt-[22px]",
        className,
      )}
    >
      <header className="flex items-center justify-between gap-3">
        <WidgetLabel id="swift-widget-insight" className="text-[#424242]">
          Insight
        </WidgetLabel>
        <ChevronRight className="size-4 text-[#0a0a0a]" strokeWidth={2} aria-hidden />
      </header>
      {isLoading ? (
        <Skeleton className="mt-3 h-12 w-full bg-black/5" />
      ) : (
        <button type="button" onClick={open} className="flex flex-1 cursor-pointer flex-col justify-between gap-4 pt-3 text-left after:absolute after:inset-0">
          <span className="swift-fit-clamp2 line-clamp-3 font-garamond text-[20px] font-medium leading-[26px] text-[#0a0a0a]">
            {insight ? <AccentedTitle text={insight.title} /> : list?.generating ? "Finding patterns in your stories…" : "Insights appear once you’ve shared a few stories."}
          </span>
          {insight ? (
            <span className="font-rounded text-xs text-[#424242]">
              From {insight.source_count} {insight.source_count === 1 ? "story" : "stories"}
            </span>
          ) : null}
        </button>
      )}
    </section>
  );
}

/* ---------- Calendar and clock ---------- */

function useNow(intervalMs = 10_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

/** "Africa/Lagos" → "Lagos time". */
function placeTime() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const place = zone?.split("/").pop()?.replace(/_/g, " ");
    return place ? `${place} time` : "Local time";
  } catch {
    return "Local time";
  }
}

/** Today, the time, and this month with every day you saved a story marked. */
export function CalendarWidget({ className }: { className?: string }) {
  const now = useNow();
  const today = dayjs(now);
  const month = today.startOf("month");
  const { data } = useSWR<Page<IMemory>>(storiesBetween(month, month.add(1, "month"), 100));
  const storyDays = useMemo(
    () => new Set((data?.data?.docs ?? []).map((story) => new Date(story.created_at).getDate())),
    [data],
  );
  // Weeks start on Monday.
  const lead = (month.day() + 6) % 7;
  const cells = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: month.daysInMonth() }, (_, index) => index + 1),
  ];
  const zoneLabel = useMemo(placeTime, []);

  return (
    <section aria-labelledby="swift-widget-calendar" className={cn("swift-card flex min-w-0 flex-col !pt-[22px]", className)}>
      <div className="flex flex-1 flex-wrap gap-x-8 gap-y-5 sm:flex-nowrap">
        <div className="flex w-[108px] shrink-0 flex-col">
          <WidgetLabel id="swift-widget-calendar" className="text-[var(--swift-accent-text)]">
            {today.format("dddd")}
          </WidgetLabel>
          <span className="mt-1 font-garamond text-[72px] leading-[80px] tracking-[-0.02em] text-[var(--swift-text)]">
            {today.date()}
          </span>
          <time dateTime={now.toISOString()} className="mt-2 font-azeret text-[22px] leading-7 tracking-[0.02em] text-[var(--swift-text)] tabular-nums">
            {today.format("HH:mm")}
          </time>
          <span className="mt-0.5 font-rounded text-xs text-[var(--swift-text-muted)]">{zoneLabel}</span>
        </div>
        <div className="min-w-0 flex-1">
          <WidgetLabel className="text-[var(--swift-accent-text)]">{today.format("MMMM")}</WidgetLabel>
          <div role="grid" aria-label={today.format("MMMM YYYY")} className="mt-1 grid grid-cols-7 text-center">
            {WEEKDAYS.map((day, i) => (
              <span key={i} aria-hidden className="pb-1 font-azeret text-[11px] font-medium leading-5 text-[var(--swift-text-muted)]">
                {day}
              </span>
            ))}
            {cells.map((day, i) => {
              const isToday = day === today.date();
              const hasStory = day !== null && storyDays.has(day);
              return (
                <span
                  key={i}
                  role={day ? "gridcell" : undefined}
                  aria-current={isToday ? "date" : undefined}
                  aria-label={day ? `${today.format("MMMM")} ${day}${hasStory ? ", a story saved" : ""}` : undefined}
                  className="relative flex h-7 items-center justify-center"
                >
                  {day ? (
                    <span
                      className={cn(
                        "flex size-[26px] items-center justify-center rounded-full font-rounded text-xs tabular-nums",
                        isToday
                          ? "bg-[#FD661A] font-semibold text-white"
                          : hasStory
                            ? "font-semibold text-[var(--swift-text)]"
                            : "text-[var(--swift-text-body)]",
                      )}
                    >
                      {day}
                    </span>
                  ) : null}
                  {hasStory && !isToday ? (
                    <span aria-hidden className="absolute bottom-[-1px] size-[3px] rounded-full bg-[#FD661A]" />
                  ) : null}
                </span>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 border-t border-[var(--swift-card-line)] pt-3.5 font-rounded text-[13px] text-[var(--swift-text-body)]">
        <span aria-hidden className="size-1.5 rounded-full bg-[#FD661A]" />
        {storyDays.size} story {storyDays.size === 1 ? "day" : "days"} this month
      </div>
    </section>
  );
}

/* ---------- Recent stories ---------- */

/** "Today", "Yesterday", "Mon" within the week, then "Dec 3"; another year adds it. */
function storyDate(value: string) {
  const day = dayjs(value);
  const today = dayjs().startOf("day");
  if (day.isAfter(today)) return "Today";
  if (day.isAfter(today.subtract(1, "day"))) return "Yesterday";
  if (day.isAfter(today.subtract(6, "day"))) return day.format("ddd");
  return day.format(day.year() === today.year() ? "MMM D" : "MMM D, YYYY");
}

export function RecentStoriesWidget({ className, limit = 3 }: { className?: string; limit?: number }) {
  const { data, isLoading } = useSWR<Page<IMemory>>(`${endpoint.memories}?page=1&limit=${limit}&sort=-created_at`);
  const stories = (data?.data?.docs ?? []).slice(0, limit);
  return (
    <Widget label="Recent stories" className={className} bodyClassName="pt-2.5">
      {isLoading ? (
        <div className="flex flex-col gap-3 pt-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-5 w-full" />
          ))}
        </div>
      ) : stories.length ? (
        <ul className="swift-card-rows flex flex-col">
          {stories.map((story, i) => (
            <li key={story._id} className={cn(i === 2 && "swift-fit-hide")}>
              <Link to={storyDestination(story)} className="flex items-baseline justify-between gap-3 py-2 no-underline">
                <span className="truncate font-rounded text-sm font-semibold text-[var(--swift-text)]">{story.title || "Untitled story"}</span>
                <time dateTime={story.created_at} className="shrink-0 font-rounded text-xs text-[var(--swift-text-muted)] tabular-nums">
                  {storyDate(story.created_at)}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <WidgetNote className="pt-1">Your stories will show here. Write or record one from the dock below.</WidgetNote>
      )}
    </Widget>
  );
}

/* ---------- Ambience ---------- */

/** A record, drawn as in the design: black grooves round an orange label. It turns while music plays. */
function Vinyl({ spinning }: { spinning: boolean }) {
  return (
    <svg
      viewBox="0 0 138 138"
      aria-hidden
      className={cn("size-[138px] shrink-0 lg:aspect-square lg:h-full lg:max-h-[138px] lg:w-auto animate-[spin_6s_linear_infinite] motion-reduce:animate-none", !spinning && "[animation-play-state:paused]")}
    >
      <circle cx="69" cy="69" r="68.5" fill="#0b0c10" stroke="#333" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx="69" cy="69" r={64 - i * 2.6} fill="none" stroke="#1c1e25" strokeWidth="0.8" />
      ))}
      <circle cx="69" cy="69" r="26" fill="#FD661A" />
      <rect x="62" y="52" width="14" height="2" rx="1" fill="#0a0a0a" />
      <circle cx="69" cy="69" r="4" fill="#0a0a0a" />
    </svg>
  );
}

/** Background music: the current sound, its place in the list, and play, back and next. */
export function AmbienceWidget({ className }: { className?: string }) {
  const { user, setUser } = useStore();
  const { trigger, isMutating } = useFetcher(endpoint.profile, "put");
  const { isPlaying, isBuffering, currentTrack, playTrack, pauseTrack, resumeTrack, audioFiles } = useBackgroundMusic();
  const saving = useRef(false);
  const playing = isPlaying || isBuffering;
  const savedIndex = audioFiles.findIndex((track) => track.key === (currentTrack ?? user?.bg_music));
  const index = Math.max(savedIndex, 0);
  const track = audioFiles[index];

  const choose = useCallback(
    async (key: string) => {
      if (saving.current) return;
      if (key === currentTrack) {
        if (playing) pauseTrack();
        else resumeTrack();
        return;
      }
      saving.current = true;
      try {
        const result = await trigger({ bg_music: key });
        if (!result?.success) throw new Error(result?.message || "Couldn’t change the music.");
        if (user) setUser({ ...user, bg_music: key });
        playTrack(key);
        void Promise.resolve(mutate(endpoint.profile)).catch(() => undefined);
      } catch (error) {
        reportFetcherError(error, "Couldn’t change the music.");
      } finally {
        saving.current = false;
      }
    },
    [currentTrack, pauseTrack, playTrack, playing, resumeTrack, setUser, trigger, user],
  );
  const skip = (by: number) => {
    if (!audioFiles.length) return;
    void choose(audioFiles[(index + by + audioFiles.length) % audioFiles.length].key);
  };
  const control = "flex size-9 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 disabled:opacity-40";

  return (
    <section
      aria-labelledby="swift-widget-ambience"
      className={cn("swift-ambience flex min-w-0 items-center justify-between gap-4 overflow-hidden rounded-[20px] p-5 pt-[22px]", className)}
    >
      <div className="flex h-full min-w-0 flex-col justify-between">
        <div>
          <WidgetLabel id="swift-widget-ambience" className="text-[#C9C9C9]">
            Ambience
          </WidgetLabel>
          <p className="mt-2 truncate font-garamond text-[28px] font-medium leading-8 tracking-[-0.005em] text-white" aria-live="polite">
            {track?.title ?? "No music yet"}
          </p>
          {audioFiles.length ? (
            <p className="swift-fit-hide mt-0.5 font-rounded text-xs text-[#C9C9C9]">
              Sound {index + 1} of {audioFiles.length}
            </p>
          ) : null}
        </div>
        <div className="-ml-2 mt-3 flex items-center gap-3">
          <button type="button" aria-label="Previous sound" disabled={isMutating || audioFiles.length < 2} onClick={() => skip(-1)} className={control}>
            <SkipBack className="size-[18px]" fill="currentColor" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            disabled={isMutating || !track}
            onClick={() => track && void choose(track.key)}
            className={control}
          >
            {playing ? <Pause className="size-5" fill="currentColor" aria-hidden /> : <Play className="size-5" fill="currentColor" aria-hidden />}
          </button>
          <button type="button" aria-label="Next sound" disabled={isMutating || audioFiles.length < 2} onClick={() => skip(1)} className={control}>
            <SkipForward className="size-[18px]" fill="currentColor" aria-hidden />
          </button>
        </div>
      </div>
      <Vinyl spinning={playing} />
    </section>
  );
}

/* ---------- Topics ---------- */

export function TopicsWidget({ className }: { className?: string }) {
  const { data } = useSWR(endpoint.exploreCategories);
  const categories = resolveExploreCatalog(data?.data).categories.slice(0, 3);
  return (
    <Widget
      label="Topics"
      className={className}
      bodyClassName="justify-center pt-2"
      labelAside={
        <Link to="/explore" aria-label="All topics" className="-my-2 -mr-2 flex size-8 items-center justify-center rounded-full text-[var(--swift-text)] hover:bg-[var(--swift-soft)]">
          <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
        </Link>
      }
    >
      <ul className="flex flex-col gap-1.5">
        {categories.map((category, i) => (
          <li key={category.slug} className={cn(i === 2 && "swift-fit-hide")}>
            <Link
              to={`/explore/categories/${category.slug}`}
              className="group flex items-center gap-2.5 rounded-[8px] font-rounded text-[13px] font-medium text-[var(--swift-text)] no-underline"
            >
              <span className="size-8 shrink-0 overflow-hidden rounded-[8px] bg-[var(--swift-soft)]">
                <ExploreCategoryImage slug={category.slug} sizes="32px" className="size-full object-cover transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none" />
              </span>
              <span className="min-w-0 truncate">{category.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Widget>
  );
}

/* ---------- In your words ---------- */

export function InYourWordsWidget({ className }: { className?: string }) {
  const { data, isLoading } = useSWR<Page<IMemory>>(latestStories);
  const day = dayjs().diff(dayjs("2026-01-01"), "day");
  const quote = useMemo(() => pickQuote(data?.data?.docs ?? [], day), [data, day]);
  return (
    <Widget label="In your words" className={className} bodyClassName="pt-3">
      {isLoading ? (
        <Skeleton className="h-12 w-full" />
      ) : quote ? (
        <Link to={storyDestination(quote.story)} className="flex min-h-0 flex-1 flex-col justify-between gap-3 no-underline">
          <blockquote className={cn(titleClass, "swift-fit-clamp2 line-clamp-3 text-[20px] leading-[26px]")}>“{quote.text}”</blockquote>
          <span className="truncate font-rounded text-xs text-[var(--swift-text-muted)]">
            {quote.story.title || "Your story"}, {dayjs(quote.story.created_at).format("D MMM")}
          </span>
        </Link>
      ) : (
        <WidgetNote>Tell a few stories, and lines worth keeping will come back to you here.</WidgetNote>
      )}
    </Widget>
  );
}

/* ---------- Weather ---------- */

type Weather = { place: string; temp: number; high: number; low: number; humidity: number; code: number; day: boolean; unit: "C" | "F" };

/** Where to forecast for: the city on your profile, else your device's time zone city. */
function weatherPlace(location?: string) {
  const fromProfile = location?.split(",")[0]?.trim();
  if (fromProfile) return fromProfile;
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone?.split("/").pop()?.replace(/_/g, " ") ?? "";
  } catch {
    return "";
  }
}

/** WMO weather codes, as Open-Meteo reports them. */
function describeWeather(code: number, day: boolean) {
  if (code === 0) return { text: day ? "Sunny" : "Clear", Icon: day ? Sun : Moon };
  if (code <= 2) return { text: "Cloudy", Icon: day ? CloudSun : CloudMoon };
  if (code === 3) return { text: "Grey", Icon: Cloud };
  if (code <= 48) return { text: "Fog", Icon: CloudFog };
  if (code <= 57) return { text: "Drizzle", Icon: CloudDrizzle };
  if (code <= 67 || (code >= 80 && code <= 82)) return { text: "Rain", Icon: CloudRain };
  if (code <= 77 || code === 85 || code === 86) return { text: "Snow", Icon: CloudSnow };
  return { text: "Storms", Icon: CloudLightning };
}

/** Fahrenheit only for US English on a US clock; everyone else, including Nigeria, gets Celsius. */
function usesFahrenheit() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    return /-US$/i.test(navigator.language) && /^(America\/|Pacific\/Honolulu|US\/)/.test(zone);
  } catch {
    return false;
  }
}

async function loadWeather(place: string): Promise<Weather | null> {
  const fahrenheit = usesFahrenheit();
  const geo = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(place)}`).then((r) => r.json());
  const spot = geo?.results?.[0];
  if (!spot) return null;
  const params = new URLSearchParams({
    latitude: String(spot.latitude),
    longitude: String(spot.longitude),
    current: "temperature_2m,relative_humidity_2m,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "1",
    ...(fahrenheit ? { temperature_unit: "fahrenheit" } : {}),
  });
  const data = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`).then((r) => r.json());
  if (!data?.current) return null;
  return {
    place: spot.name ?? place,
    temp: Math.round(data.current.temperature_2m),
    high: Math.round(data.daily.temperature_2m_max[0]),
    low: Math.round(data.daily.temperature_2m_min[0]),
    humidity: Math.round(data.current.relative_humidity_2m),
    code: data.current.weather_code,
    day: data.current.is_day === 1,
    unit: fahrenheit ? "F" : "C",
  };
}

/** Today's weather where you are, from Open-Meteo. */
export function WeatherWidget({ className }: { className?: string }) {
  const { user } = useStore();
  const place = weatherPlace(user?.location);
  const { data: weather, isLoading } = useSWR(place ? ["swift:weather", place] : null, () => loadWeather(place), {
    refreshInterval: 30 * 60_000,
    shouldRetryOnError: false,
  });
  const look = weather ? describeWeather(weather.code, weather.day) : null;

  return (
    <section
      aria-labelledby="swift-widget-weather"
      className={cn("flex min-w-0 flex-col justify-between overflow-hidden rounded-[20px] bg-[#3D6FC4] p-5 pt-[22px] text-white", className)}
    >
      <header className="flex items-start justify-between gap-3">
        <WidgetLabel id="swift-widget-weather" className="truncate text-white">
          {weather?.place ?? (place || "Weather")}
        </WidgetLabel>
        {look ? <look.Icon className="-mt-1 size-5 shrink-0" strokeWidth={1.75} aria-hidden /> : null}
      </header>
      {weather && look ? (
        <div className="flex flex-col gap-1">
          <p className="font-garamond text-[48px] leading-[50px] tracking-[-0.02em]">{weather.temp}°</p>
          <p className="truncate font-rounded text-xs leading-4" title={`${look.text}, humidity ${weather.humidity}%`}>
            {look.text} · H {weather.high}° L {weather.low}°
          </p>
        </div>
      ) : isLoading ? (
        <Skeleton className="h-14 w-20 bg-white/20" />
      ) : (
        <p className="font-rounded text-xs leading-4 text-white/85">
          Add your city to your profile to see the weather here.
        </p>
      )}
    </section>
  );
}

/* ---------- Daily briefing ---------- */

const NUMBER_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const categoryTitles = new Map(resolveExploreCatalog(null).categories.map((category) => [category.slug, category.title.toLowerCase()]));

/** A short note on your week, written from your own stories. */
function briefingText(stories: IMemory[]) {
  if (!stories.length) return "No stories yet this week. Today’s reflection is a good place to start.";
  const count = stories.length;
  const counted = `${NUMBER_WORDS[count] ?? count} ${count === 1 ? "story" : "stories"} this week`;
  const tally = new Map<string, number>();
  for (const story of stories) {
    const topic = story.category && categoryTitles.get(story.category as never);
    if (topic) tally.set(topic, (tally.get(topic) ?? 0) + 1);
  }
  const [topic, times] = [...tally.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
  const about = topic
    ? times === count
      ? count === 1
        ? `, about ${topic}`
        : `, ${count === 2 ? "both" : "all"} about ${topic}`
      : `, mostly about ${topic}`
    : "";
  const latest = stories[0]?.title?.trim();
  return `${counted}${about}.${latest ? ` One thing to come back to: “${latest}”.` : ""}`;
}

/** Duration as m:ss. */
function clock(seconds: number) {
  const whole = Math.max(1, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Plays text in your Memento's own voice (the one picked in Chat settings), through the app's speech service. */
function useMementoVoice(text: string) {
  const [state, setState] = useState<"idle" | "loading" | "playing">("idle");
  const [duration, setDuration] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const spokenText = useRef<string | null>(null);
  const request = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    request.current?.abort();
    request.current = null;
    audio.current?.pause();
    if (audio.current) audio.current.currentTime = 0;
    setState("idle");
  }, []);

  useEffect(() => () => {
    request.current?.abort();
    audio.current?.pause();
  }, []);

  const play = async () => {
    if (state !== "idle") return stop();
    try {
      // The clip for this text is kept, so listening again doesn't ask for it twice.
      if (!audio.current || spokenText.current !== text) {
        setState("loading");
        const controller = new AbortController();
        request.current = controller;
        const clip = await requestSpokenAudio(text, controller.signal);
        if (controller.signal.aborted) return;
        const player = new Audio(`data:${clip.mimeType};base64,${clip.audioBase64}`);
        player.onloadedmetadata = () => Number.isFinite(player.duration) && setDuration(player.duration);
        player.onended = () => setState("idle");
        audio.current = player;
        spokenText.current = text;
      }
      await audio.current.play();
      setState("playing");
    } catch (error) {
      if (request.current?.signal.aborted) return;
      setState("idle");
      reportFetcherError(error, "Your briefing couldn’t be read aloud. Try again.");
    } finally {
      request.current = null;
    }
  };

  return { state, play, duration: spokenText.current === text ? duration : null };
}

export function BriefingWidget({ className }: { className?: string }) {
  const weekStart = useMemo(() => dayjs().subtract(7, "day"), []);
  const { data, isLoading } = useSWR<Page<IMemory>>(`${endpoint.memories}?page=1&limit=20&sort=-created_at`);
  const stories = (data?.data?.docs ?? []).filter((story) => dayjs(story.created_at).isAfter(weekStart));
  const text = briefingText(stories);
  const voice = useMementoVoice(text);
  // Until the clip is in, its length is estimated at an easy speaking pace.
  const length = voice.duration ?? Math.max(5, text.split(/\s+/).length / 2.4);

  return (
    <Widget label="Daily briefing" className={className} bodyClassName="swift-fit-tight justify-between gap-4 pt-2">
      {isLoading ? (
        <Skeleton className="h-10 w-full" />
      ) : (
        <p className="swift-fit-clamp1 line-clamp-3 font-rounded text-sm leading-5 text-[var(--swift-text-body)]">{text}</p>
      )}
      {!isLoading ? (
        <button
          type="button"
          onClick={() => void voice.play()}
          aria-pressed={voice.state === "playing"}
          aria-busy={voice.state === "loading"}
          className="swift-fit-small flex h-10 w-fit shrink-0 cursor-pointer items-center gap-2 rounded-[10px] bg-[var(--swift-soft)] px-4 font-rounded text-base font-semibold text-[var(--swift-text)] transition-transform active:scale-[0.97]"
        >
          {voice.state === "playing" ? (
            <Square className="size-3.5" fill="currentColor" aria-hidden />
          ) : voice.state === "loading" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Play className="size-4" fill="currentColor" aria-hidden />
          )}
          {voice.state === "playing" ? "Stop" : voice.state === "loading" ? "Getting ready…" : `Listen · ${clock(length)}`}
        </button>
      ) : null}
    </Widget>
  );
}
