import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useSWR, { mutate } from "swr";
import dayjs from "dayjs";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import endpoint from "@/api/endpoint";
import { fetcher } from "@/api/fetcher";
import { reportFetcherError } from "@/api/report-fetcher-error";
import type { IResponse } from "@/api/interface";
import useFetcher from "@/hooks/use-fetcher";
import { useStore } from "@/hooks/use-store";
import { useBackgroundMusic } from "@/hooks/use-background-music";
import { useInsights } from "@/features/insights/use-insights";
import { useSignedMediaAccess } from "@/features/media/signed-media-access";
import type { UserStatsData } from "@/features/enrichment/enrichment-api.types";
import { storyDestination } from "@/lib/story-destination";
import { getPromptReplyCounts } from "@/pages/dashboard/overview/sections/prompt-reply-count";
import { StoryListThumbnail } from "@/pages/dashboard/stories/components/list-thumbnail";
import { Skeleton } from "@/components/ui/skeleton";
import { inferMimeType, uploadMimeBaseType } from "@/utility/constant";
import type { DashboardPromptSlot, IFile, IMemory } from "@/utility/interface";
import { cn } from "@/utility";
import musicImage from "@/assets/image/music.png";
import { Widget, WidgetNote } from "./widget";

type Page<T> = IResponse<{ docs?: T[] }>;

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

/** Photos from this date in past years; until there are any, the latest photos. */
export function OnThisDayWidget({ className }: { className?: string }) {
  const today = dayjs().startOf("day");
  const { data: pastYears, isLoading } = useSWR(`swift:on-this-day:${today.format("MM-DD")}`, async () => {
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
  const photos = useRecent ? photosOf(recent?.data?.docs ?? []).slice(0, 8) : onThisDay;
  const [index, setIndex] = useState(0);
  const shown = photos[index % Math.max(photos.length, 1)];
  const navigate = useNavigate();
  const loading = isLoading || (useRecent && recentLoading);

  const caption = shown
    ? useRecent
      ? dayjs(shown.memory.created_at).format("MMMM D, YYYY")
      : (() => {
          const years = today.diff(dayjs(shown.memory.created_at).startOf("day"), "year");
          return `${years} ${years === 1 ? "year" : "years"} ago`;
        })()
    : "";

  return (
    <section
      aria-labelledby="swift-widget-on-this-day"
      className={cn("swift-card relative flex min-h-[260px] min-w-0 flex-col overflow-hidden !p-0", className)}
    >
      {/* The label sits over the photo, top left. */}
      <h2
        id="swift-widget-on-this-day"
        className={cn(
          "pointer-events-none absolute left-5 top-4 z-10 font-azeret text-[11px] font-medium uppercase leading-4 tracking-[0.08em]",
          shown ? "text-white drop-shadow" : "text-text-neutral-weak",
        )}
      >
        {useRecent ? "Recent photos" : "On this day"}
      </h2>
      {loading ? (
        <Skeleton className="absolute inset-0 rounded-none" />
      ) : shown ? (
        <>
          <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-16 bg-gradient-to-b from-black/35 to-transparent" />
          <button
            type="button"
            onClick={() => navigate(storyDestination(shown.memory))}
            className="group absolute inset-0 cursor-pointer overflow-hidden text-left"
            aria-label={`Open ${shown.memory.title || "story"}`}
          >
            <SignedPhoto
              key={shown.file._id}
              file={shown.file}
              memoryId={shown.memory._id}
              className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none"
            />
            <span className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-0.5 bg-gradient-to-t from-black/60 to-transparent px-5 pb-4 pt-12 text-white">
              <span className="font-garamond text-[22px] leading-7">{shown.memory.title || "Untitled story"}</span>
              <span className="font-azeret text-[11px] uppercase tracking-[0.08em] text-white/80">{caption}</span>
            </span>
          </button>
          {photos.length > 1 ? (
            <div className="absolute right-3 top-3 z-10 flex gap-1.5">
              {[
                { label: "Previous photo", Icon: ChevronLeft, step: -1 },
                { label: "Next photo", Icon: ChevronRight, step: 1 },
              ].map(({ label, Icon, step }) => (
                <button
                  key={label}
                  type="button"
                  aria-label={label}
                  onClick={() => setIndex((current) => (current + step + photos.length) % photos.length)}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/35 text-white backdrop-blur transition-colors hover:bg-black/50"
                >
                  <Icon className="size-4" aria-hidden />
                </button>
              ))}
            </div>
          ) : null}
        </>
      ) : (
        <div className="flex flex-1 items-end p-5">
          <WidgetNote>Photos you add to your stories will show here, and on this date in years to come.</WidgetNote>
        </div>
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
  const rows = (data?.data ?? []) as DashboardPromptSlot[];
  const counts = getPromptReplyCounts(rows);
  const index = rows.length ? offset % rows.length : 0;
  const row = rows[index];
  const count = counts[index];

  const open = () => {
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

  return (
    <Widget label="Today’s reflection" className={className}>
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-2/3" />
        </div>
      ) : row ? (
        <button type="button" onClick={open} className="group flex flex-1 cursor-pointer flex-col justify-between gap-4 text-left">
          <span className="font-garamond text-[22px] leading-[28px] text-text-neutral-strong sm:text-[24px] sm:leading-[30px]">
            {slotText(row)}
          </span>
          <span className="flex items-center justify-between gap-3 font-rounded text-[13px] text-text-neutral-weak">
            <span>
              {typeof count === "number" ? `${count} ${count === 1 ? "person" : "people"} answered` : null}
              {row.answered ? " · You answered" : null}
            </span>
            <span className="font-medium text-text-neutral-strong transition-transform group-hover:translate-x-0.5">
              {row.answered ? "Open" : "Answer"} →
            </span>
          </span>
        </button>
      ) : (
        <WidgetNote>Today’s reflection will be ready soon.</WidgetNote>
      )}
    </Widget>
  );
}

/* ---------- Insight ---------- */

export function InsightWidget({ className }: { className?: string }) {
  const { list, isLoading } = useInsights();
  const navigate = useNavigate();
  const insight = list?.insights?.[0];
  return (
    <Widget label="Insight" link={{ to: "/insights", text: "All insights" }} className={className}>
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
        </div>
      ) : insight ? (
        <button
          type="button"
          onClick={() => navigate("/insights", { state: { section: "insights", history: [{ kind: "insight", insight }] } })}
          className="flex cursor-pointer flex-col gap-1.5 text-left"
        >
          <span className="font-garamond text-[20px] leading-[26px] text-text-neutral-strong">{insight.title}</span>
          <span className="line-clamp-3 font-inter text-sm leading-5 text-text-neutral-weak">{insight.body}</span>
        </button>
      ) : (
        <WidgetNote>
          {list?.generating ? "Your Memento is looking for patterns in your stories…" : "Insights appear once you’ve shared a few stories."}
        </WidgetNote>
      )}
    </Widget>
  );
}

/* ---------- Calendar with clock ---------- */

function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

/** The time, today's date and this month, with a dot on each day you saved a story. */
export function CalendarWidget({ className }: { className?: string }) {
  const now = useNow();
  const month = dayjs(now).startOf("month");
  const { data } = useSWR<Page<IMemory>>(storiesBetween(month, month.add(1, "month"), 100));
  const storyDays = useMemo(
    () => new Set((data?.data?.docs ?? []).map((story) => new Date(story.created_at).getDate())),
    [data],
  );
  const cells = [
    ...Array.from({ length: month.day() }, () => null),
    ...Array.from({ length: month.daysInMonth() }, (_, index) => index + 1),
  ];
  const today = now.getDate();

  return (
    <Widget label={dayjs(now).format("dddd")} className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <time dateTime={now.toISOString()} className="font-rounded text-[40px] font-semibold leading-none tracking-tight text-text-neutral-strong tabular-nums">
          {dayjs(now).format("h:mm")}
          <span className="ml-1 text-base font-medium text-text-neutral-weak">{dayjs(now).format("A")}</span>
        </time>
        <span className="font-garamond text-[18px] text-text-neutral-weak">{dayjs(now).format("MMMM D")}</span>
      </div>
      <div role="grid" aria-label={month.format("MMMM YYYY")} className="mt-2 grid grid-cols-7 gap-y-1 text-center">
        {WEEKDAYS.map((day, index) => (
          <span key={index} aria-hidden className="font-azeret text-[10px] text-text-neutral-weaker">
            {day}
          </span>
        ))}
        {cells.map((day, index) => (
          <span
            key={index}
            role={day ? "gridcell" : undefined}
            aria-current={day === today ? "date" : undefined}
            aria-label={day ? `${month.format("MMMM")} ${day}${storyDays.has(day) ? ", a story saved" : ""}` : undefined}
            className={cn(
              "relative mx-auto flex size-7 items-center justify-center rounded-full font-rounded text-[12px] tabular-nums",
              day === today ? "bg-fill-brand-strong font-semibold text-white" : "text-text-neutral-strong",
              day && day > today && "text-text-neutral-weaker",
            )}
          >
            {day}
            {day && storyDays.has(day) ? (
              <span aria-hidden className={cn("absolute bottom-0.5 size-1 rounded-full", day === today ? "bg-white" : "bg-fill-brand-strong")} />
            ) : null}
          </span>
        ))}
      </div>
    </Widget>
  );
}

/* ---------- Recent stories ---------- */

export function RecentStoriesWidget({ className }: { className?: string }) {
  const { data, isLoading } = useSWR<Page<IMemory>>(`${endpoint.memories}?page=1&limit=4&sort=-created_at`);
  const stories = (data?.data?.docs ?? []).slice(0, 4);
  return (
    <Widget label="Recent stories" link={{ to: "/stories", text: "See all" }} className={className}>
      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : stories.length ? (
        <ul className="swift-card-rows -my-2 flex flex-col">
          {stories.map((story) => (
            <li key={story._id}>
              <Link to={storyDestination(story)} className="flex items-center gap-3 py-2.5 no-underline">
                <StoryListThumbnail memory={story} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-inter text-[15px] font-medium text-text-neutral-strong">{story.title || "Untitled story"}</span>
                  <span className="font-rounded text-xs text-text-neutral-weak">{dayjs(story.created_at).format("MMMM D, YYYY")}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <WidgetNote>Your stories will show here. Write one or record one from the dock below.</WidgetNote>
      )}
    </Widget>
  );
}

/* ---------- Ambience ---------- */

/** Background music, drawn as the app's record player. Every track is labelled Tune 1 to Tune 4. */
export function AmbienceWidget({ className }: { className?: string }) {
  const { user, setUser } = useStore();
  const { trigger, isMutating } = useFetcher(endpoint.profile, "put");
  const { isPlaying, isBuffering, currentTrack, playTrack, pauseTrack, resumeTrack, audioFiles } = useBackgroundMusic();
  const tunes = audioFiles.slice(0, 4);
  const saving = useRef(false);
  const playing = isPlaying || isBuffering;

  const select = useCallback(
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

  const currentIndex = tunes.findIndex((tune) => tune.key === currentTrack);

  return (
    <Widget label="Ambience" className={className}>
      <div className="flex items-center gap-4">
        <img
          src={musicImage}
          alt=""
          aria-hidden
          className={cn("size-[72px] shrink-0 object-contain", playing && "animate-[spin_8s_linear_infinite] motion-reduce:animate-none")}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-garamond text-[20px] leading-6 text-text-neutral-strong" aria-live="polite">
            {currentIndex >= 0 ? `Tune ${currentIndex + 1}` : "Choose a tune"}
          </span>
          <span className="font-rounded text-xs text-text-neutral-weak">{playing ? "Playing" : currentIndex >= 0 ? "Paused" : "Background music"}</span>
        </div>
        {currentIndex >= 0 ? (
          <button
            type="button"
            aria-label={playing ? "Pause music" : "Play music"}
            disabled={isMutating}
            onClick={() => void select(tunes[currentIndex].key)}
            className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-fill-neutral-strong text-text-inverse-strong transition-transform active:scale-95"
          >
            {playing ? <Pause className="size-4" fill="currentColor" aria-hidden /> : <Play className="size-4 translate-x-px" fill="currentColor" aria-hidden />}
          </button>
        ) : null}
      </div>
      <div role="group" aria-label="Tunes" className="mt-1 grid grid-cols-4 gap-1.5">
        {tunes.map((tune, index) => {
          const active = tune.key === currentTrack;
          return (
            <button
              key={tune.key}
              type="button"
              aria-pressed={active}
              disabled={isMutating}
              onClick={() => {
                if (!user) return toast.error("Sign in again to play music.");
                void select(tune.key);
              }}
              className={cn(
                "h-8 cursor-pointer rounded-full font-rounded text-xs font-medium transition-colors",
                active ? "bg-fill-neutral-strong text-text-inverse-strong" : "bg-fill-neutral-weak text-text-neutral-strong hover:bg-fill-neutral-weaker",
              )}
            >
              Tune {index + 1}
            </button>
          );
        })}
      </div>
    </Widget>
  );
}

/* ---------- Topics ---------- */

type TopicPrompt = { _id: string; title: string; category?: string; category_title?: string };

export function TopicsWidget({ className }: { className?: string }) {
  const { data, isLoading } = useSWR(endpoint.overviewPrompt);
  const topics = ((data?.data ?? []) as TopicPrompt[]).slice(0, 4);
  return (
    <Widget label="Topics" link={{ to: "/explore", text: "Browse" }} className={className}>
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : topics.length ? (
        <ul className="swift-card-rows -my-2 flex flex-col">
          {topics.map((topic) => (
            <li key={topic._id}>
              <Link to={`/chat/reply/${topic._id}`} className="flex flex-col gap-0.5 py-2.5 no-underline">
                {topic.category_title ? (
                  <span className="font-azeret text-[10px] uppercase tracking-[0.08em] text-text-neutral-weaker">{topic.category_title}</span>
                ) : null}
                <span className="line-clamp-2 font-inter text-[15px] leading-5 text-text-neutral-strong">{topic.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <WidgetNote>New topics are on their way.</WidgetNote>
      )}
    </Widget>
  );
}

/* ---------- In your words ---------- */

/** A line from your own stories or conversations. */
export function InYourWordsWidget({ className }: { className?: string }) {
  const { data, isLoading } = useSWR<IResponse<UserStatsData>>(endpoint.userStats);
  const spotlight = data?.data?.spotlight;
  const to = spotlight
    ? spotlight.source === "conversation"
      ? `/chat/${spotlight.memory_id}`
      : `/stories/${spotlight.memory_id}`
    : null;
  return (
    <Widget label="In your words" className={className}>
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-2/3" />
        </div>
      ) : spotlight?.excerpt && to ? (
        <Link to={to} className="flex flex-1 flex-col justify-between gap-3 no-underline">
          <blockquote className="line-clamp-5 font-garamond text-[20px] italic leading-[27px] text-text-neutral-strong">
            “{spotlight.excerpt.trim()}”
          </blockquote>
          <span className="truncate font-rounded text-xs text-text-neutral-weak">{spotlight.title}</span>
        </Link>
      ) : (
        <WidgetNote>Share a story or talk with your Memento, and your own words will show up here.</WidgetNote>
      )}
    </Widget>
  );
}
