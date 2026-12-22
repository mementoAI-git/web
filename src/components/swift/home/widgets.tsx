import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Moon,
  Pause,
  Play,
  SkipBack,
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
import type { UserStatsData } from "@/features/enrichment/enrichment-api.types";
import { storyDestination } from "@/lib/story-destination";
import { getPromptReplyCounts } from "@/pages/dashboard/overview/sections/prompt-reply-count";
import { getPromptAccent } from "@/pages/dashboard/overview/sections/prompt-accent";
import { avatarsForCard, createAvatarOrder } from "@/pages/dashboard/overview/sections/reflection-avatars";
import { Skeleton } from "@/components/ui/skeleton";
import { inferMimeType, uploadMimeBaseType } from "@/utility/constant";
import type { DashboardPromptSlot, IFile, IMemory } from "@/utility/interface";
import { cn } from "@/utility";
import { Widget, WidgetLabel, WidgetNote } from "./widget";

type Page<T> = IResponse<{ docs?: T[] }>;

const titleClass = "font-garamond font-medium tracking-[-0.005em] text-[var(--swift-text)]";

function isPhoto(file: IFile) {
  return uploadMimeBaseType(file.type || inferMimeType(file.name) || inferMimeType(file.url)).startsWith("image/");
}

function photosOf(stories: IMemory[]) {
  return stories.flatMap((memory) =>
    (memory.attachments ?? []).filter(isPhoto).map((file) => ({ memory, file })),
  );
}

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
  const { data: recent, isLoading: recentLoading } = useSWR<Page<IMemory>>(
    useRecent ? `${endpoint.stories}?page=1&limit=30` : null,
  );
  const photos = (useRecent ? photosOf(recent?.data?.docs ?? []) : onThisDay).slice(0, 8);
  const [index, setIndex] = useState(0);
  const shown = photos.length ? photos[index % photos.length] : undefined;
  const navigate = useNavigate();
  const loading = isLoading || (useRecent && recentLoading);
  const step = (by: number) => setIndex((current) => (current + by + photos.length) % photos.length);

  return (
    <section
      aria-labelledby="swift-widget-on-this-day"
      className={cn("swift-card relative isolate flex min-w-0 flex-col justify-end overflow-hidden !p-0", className)}
    >
      {loading ? <Skeleton className="absolute inset-0 rounded-none" /> : null}
      {shown ? (
        <>
          <SignedPhoto
            key={shown.file._id}
            file={shown.file}
            memoryId={shown.memory._id}
            className="absolute inset-0 -z-10 size-full object-cover"
          />
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[124px] bg-gradient-to-t from-[rgba(10,10,10,0.85)] to-transparent" />
          {photos.length > 1 ? (
            <>
              <button type="button" aria-label="Previous photo" onClick={() => step(-1)} className={cn(photoArrow, "left-3")}>
                <ChevronLeft className="size-[18px]" strokeWidth={2} aria-hidden />
              </button>
              <button type="button" aria-label="Next photo" onClick={() => step(1)} className={cn(photoArrow, "right-3")}>
                <ChevronRight className="size-[18px]" strokeWidth={2} aria-hidden />
              </button>
              <div aria-hidden className="absolute bottom-9 right-6 flex items-center gap-1.5">
                {photos.map((photo, dot) => (
                  <span
                    key={`${photo.memory._id}:${photo.file._id}`}
                    className={cn(
                      "h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none",
                      dot === index % photos.length ? "w-[18px] bg-white" : "w-1.5 bg-[rgba(250,250,250,0.45)]",
                    )}
                  />
                ))}
              </div>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => navigate(storyDestination(shown.memory))}
            className="flex cursor-pointer flex-col gap-1.5 px-6 pb-[22px] text-left"
          >
            <WidgetLabel id="swift-widget-on-this-day" className="text-white">
              {useRecent ? "Recent photos" : "On this day"} · {dayjs(shown.memory.created_at).year()}
            </WidgetLabel>
            <span className="max-w-[80%] font-garamond text-[28px] font-medium leading-8 tracking-[-0.005em] text-white">
              {shown.memory.title || "Untitled story"}
            </span>
          </button>
        </>
      ) : !loading ? (
        <div className="flex flex-1 flex-col justify-between p-5 pt-[22px]">
          <WidgetLabel id="swift-widget-on-this-day">On this day</WidgetLabel>
          <WidgetNote>Photos you add to your stories will come back here on the same day in years to come.</WidgetNote>
        </div>
      ) : (
        <span id="swift-widget-on-this-day" className="sr-only">On this day</span>
      )}
    </section>
  );
}

/* ---------- Today's reflection ---------- */

function slotText(row: DashboardPromptSlot) {
  return row.slot_kind === "ai" ? row.ai_prompt_text : row.prompt.title;
}

export function ReflectionWidget({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { data: shuffle } = useSWR(`${endpoint.prompts}/shuffle`);
  const offset = (shuffle?.data as { used?: number } | undefined)?.used ?? 0;
  const { data, isLoading } = useSWR(`${endpoint.prompts}?date_key=${encodeURIComponent(dayjs().format("YYYY-MM-DD"))}`);
  const [avatarOrder] = useState(createAvatarOrder);
  const rows = (data?.data ?? []) as DashboardPromptSlot[];
  const counts = getPromptReplyCounts(rows);
  const index = rows.length ? offset % rows.length : 0;
  const row = rows[index];
  const count = counts[index];
  const faces = avatarsForCard(avatarOrder, index);

  /** Opens today's reflection as the app does; by voice, the call starts as it opens. */
  const answer = (byVoice: boolean) => {
    if (!row) return;
    const ai = row.slot_kind === "ai";
    navigate(`/chat/reflection/new${byVoice ? "?voice=1" : ""}`, {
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

  return (
    <Widget label="Today’s reflection" className={className} bodyClassName="justify-between gap-6 pt-[18px]">
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-full" />
          <Skeleton className="h-7 w-2/3" />
        </div>
      ) : row ? (
        <>
          <p className={cn(titleClass, "text-[24px] leading-[28px] sm:text-[28px] sm:leading-8")}>{slotText(row)}</p>
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => answer(true)}
                className="h-11 cursor-pointer rounded-[10px] bg-[var(--swift-text)] px-[18px] font-rounded text-base font-semibold text-[var(--swift-on-text)] transition-transform active:scale-[0.97]"
              >
                {row.answered ? "Talk about it again" : "Answer by voice"}
              </button>
              <button
                type="button"
                onClick={() => answer(false)}
                className="h-11 cursor-pointer rounded-[10px] bg-[var(--swift-soft)] px-[18px] font-rounded text-base font-semibold text-[var(--swift-text)] transition-transform active:scale-[0.97]"
              >
                Write
              </button>
            </div>
            {typeof count === "number" ? (
              <div className="flex items-center gap-2">
                <span className="flex">
                  {faces.map((face, i) => (
                    <img
                      key={face}
                      src={face}
                      alt=""
                      aria-hidden
                      className={cn("size-7 rounded-full object-cover ring-2 ring-white", i > 0 && "-ml-2")}
                    />
                  ))}
                </span>
                <span className="font-rounded text-xs text-[var(--swift-text-muted)]">
                  {count} {count === 1 ? "person has" : "people have"} answered this today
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
          <span className="line-clamp-3 font-garamond text-[20px] font-medium leading-[26px] text-[#0a0a0a]">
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
          {stories.map((story) => (
            <li key={story._id}>
              <Link to={storyDestination(story)} className="flex items-baseline justify-between gap-3 py-2 no-underline">
                <span className="truncate font-rounded text-sm font-semibold text-[var(--swift-text)]">{story.title || "Untitled story"}</span>
                <span className="shrink-0 font-azeret text-[11px] font-medium tracking-[0.1em] text-[var(--swift-text-muted)]">
                  {dayjs(story.created_at).format("DD · MM")}
                </span>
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
      className={cn("size-[138px] shrink-0 animate-[spin_6s_linear_infinite] motion-reduce:animate-none", !spinning && "[animation-play-state:paused]")}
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
          <p className="mt-3 truncate font-garamond text-[28px] font-medium leading-8 tracking-[-0.005em] text-white" aria-live="polite">
            {track?.title ?? "No music yet"}
          </p>
          {audioFiles.length ? (
            <p className="mt-0.5 font-rounded text-xs text-[#C9C9C9]">
              Sound {index + 1} of {audioFiles.length}
            </p>
          ) : null}
        </div>
        <div className="-ml-2 mt-4 flex items-center gap-3">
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
    <Widget label="Topics" className={className} bodyClassName="justify-between pt-2">
      <ul className="flex flex-col">
        {categories.map((category) => (
          <li key={category.slug}>
            <Link
              to={`/explore/categories/${category.slug}`}
              className="flex items-center justify-between gap-2 py-[5px] font-rounded text-[13px] font-medium text-[var(--swift-text)] no-underline"
            >
              <span className="truncate">{category.title}</span>
              <ChevronRight className="size-4 shrink-0" strokeWidth={2} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/explore" className="font-rounded text-xs font-medium text-[var(--swift-accent-text)] underline underline-offset-2">
        All topics
      </Link>
    </Widget>
  );
}

/* ---------- In your words ---------- */

/** A line from your own stories or conversations, with where it came from. */
export function InYourWordsWidget({ className }: { className?: string }) {
  const { data, isLoading } = useSWR<IResponse<UserStatsData>>(endpoint.userStats);
  const spotlight = data?.data?.spotlight;
  const to = spotlight
    ? spotlight.source === "conversation"
      ? `/chat/${spotlight.memory_id}`
      : `/stories/${spotlight.memory_id}`
    : null;
  return (
    <Widget label="In your words" className={className} bodyClassName="pt-3">
      {isLoading ? (
        <Skeleton className="h-12 w-full" />
      ) : spotlight?.excerpt && to ? (
        <Link to={to} className="flex flex-1 flex-col justify-between gap-3 no-underline">
          <blockquote className={cn(titleClass, "line-clamp-3 text-[20px] leading-[26px]")}>“{spotlight.excerpt.trim()}”</blockquote>
          <span className="truncate font-rounded text-xs text-[var(--swift-text-muted)]">{spotlight.title}</span>
        </Link>
      ) : (
        <WidgetNote>Share a story or talk with your Memento, and your own words will show up here.</WidgetNote>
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
  const when = day ? "today" : "tonight";
  if (code === 0) return { text: `Clear ${when}`, Icon: day ? Sun : Moon };
  if (code <= 2) return { text: `Partly cloudy ${when}`, Icon: day ? CloudSun : CloudMoon };
  if (code === 3) return { text: "Overcast", Icon: Cloud };
  if (code <= 48) return { text: "Foggy", Icon: CloudFog };
  if (code <= 57) return { text: "Drizzle", Icon: CloudDrizzle };
  if (code <= 67 || (code >= 80 && code <= 82)) return { text: "Rain", Icon: CloudRain };
  if (code <= 77 || code === 85 || code === 86) return { text: "Snow", Icon: CloudSnow };
  return { text: "Thunderstorms", Icon: CloudLightning };
}

async function loadWeather(place: string): Promise<Weather | null> {
  const fahrenheit = /-US$/i.test(navigator.language);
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
        <>
          <p className="font-garamond text-[52px] leading-[56px] tracking-[-0.02em]">{weather.temp}°</p>
          <p className="font-rounded text-xs leading-4">
            {look.text}
            <br />H {weather.high}° · L {weather.low}° · humid {weather.humidity}%
          </p>
        </>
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

/** Reading time at an easy spoken pace. */
function spokenLength(text: string) {
  const seconds = Math.max(5, Math.round(text.split(/\s+/).length / 2.4));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function BriefingWidget({ className }: { className?: string }) {
  const weekStart = useMemo(() => dayjs().subtract(7, "day"), []);
  const { data, isLoading } = useSWR<Page<IMemory>>(`${endpoint.memories}?page=1&limit=20&sort=-created_at`);
  const stories = (data?.data?.docs ?? []).filter((story) => dayjs(story.created_at).isAfter(weekStart));
  const text = briefingText(stories);
  const [speaking, setSpeaking] = useState(false);
  const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;
  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel(); }, [canSpeak]);

  const listen = () => {
    if (!canSpeak) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text.replace(/[“”]/g, ""));
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  return (
    <Widget label="Daily briefing" className={className} bodyClassName="justify-between gap-4 pt-2">
      {isLoading ? (
        <Skeleton className="h-10 w-full" />
      ) : (
        <p className="font-rounded text-sm leading-5 text-[var(--swift-text-body)]">{text}</p>
      )}
      {canSpeak && !isLoading ? (
        <button
          type="button"
          onClick={listen}
          aria-pressed={speaking}
          className="flex h-11 w-fit cursor-pointer items-center gap-2 rounded-[10px] bg-[var(--swift-soft)] px-4 font-rounded text-base font-semibold text-[var(--swift-text)] transition-transform active:scale-[0.97]"
        >
          {speaking ? <Square className="size-3.5" fill="currentColor" aria-hidden /> : <Play className="size-4" fill="currentColor" aria-hidden />}
          {speaking ? "Stop" : `Listen · ${spokenLength(text)}`}
        </button>
      ) : null}
    </Widget>
  );
}
