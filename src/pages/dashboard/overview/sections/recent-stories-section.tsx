import { storyDestination } from "@/lib/story-destination";
import { Plus } from "lucide-react";
import { Link } from "react-router-dom";
import useSWR from "swr";
import dayjs from "dayjs";
import endpoint from "@/api/endpoint";
import { Button } from "@/components/ui/button";
import { useModal } from "@/hooks/use-modal";
import { Skeleton } from "@/components/ui/skeleton";
import { TypographyH2, TypographyMuted } from "@/components/ui/typography";
import { StoryListThumbnail } from "@/pages/dashboard/stories/components/list-thumbnail";
import { storyRecording } from "@/features/recording/story-recording";
import { inferMimeType, uploadMimeBaseType } from "@/utility/constant";
import type { IMemory } from "@/utility/interface";
import { isVoiceConversationName } from "@/utility/file-label";

interface StoriesResponse {
  data?: { docs?: IMemory[] };
}

function formatStoryDate(date: string) {
  const day = dayjs(date);
  const now = dayjs();
  const time = day.format("h:mm A");
  if (day.isSame(now, "day")) return `Today · ${time}`;
  if (day.isSame(now.subtract(1, "day"), "day")) return `Yesterday · ${time}`;
  return `${day.format("MMM D")} · ${time}`;
}

/** What the story mostly is, for the cards' small line: a voice conversation or note, a photo, a video or text. */
function storyKind(story: IMemory) {
  if (story.capture_source === "voice_call" || story.attachments?.some((file) => isVoiceConversationName(file.name)))
    return "Voice conversation";
  const types = (story.attachments ?? []).map((file) =>
    uploadMimeBaseType(file.type || inferMimeType(file.name) || inferMimeType(file.url)),
  );
  if (types.some((type) => type.startsWith("audio/"))) return "Voice note";
  if (types.some((type) => type.startsWith("video/"))) return "Video";
  if (types.some((type) => type.startsWith("image/"))) return "Photo";
  return "Text";
}

function storyDay(date: string) {
  const day = dayjs(date);
  if (day.isSame(dayjs(), "day")) return "Today";
  if (day.isSame(dayjs().subtract(1, "day"), "day")) return "Yesterday";
  return day.format(day.isSame(dayjs(), "year") ? "MMM D" : "MMM D, YYYY");
}

function plainText(html?: string) {
  if (!html) return "";
  if (typeof DOMParser === "undefined") return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").replace(/\s+/g, " ").trim();
}

function storyTitle(story: IMemory) {
  return (story.prompt_type && story.prompt_text?.trim()) || story.title || "Untitled story";
}

function formatDuration(seconds?: number) {
  if (!seconds || !Number.isFinite(seconds)) return "";
  const total = Math.round(seconds);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Swift Home: three cards in a row, all the same shape so they read as one set. The story's picture
 * (or its pattern, as on the Stories page) and the day, the title, then one quiet line: the opening
 * words, or for a recording what it is and how long it runs.
 */
function StoryCard({ story }: { story: IMemory }) {
  const recording = storyRecording(story);
  const kind = storyKind(story);
  const duration = formatDuration(recording?.duration);
  const excerpt = recording ? "" : plainText(story.body);
  const detail = excerpt || [kind, duration].filter(Boolean).join(" · ");
  return (
    <Link
      to={storyDestination(story)}
      className="swift-card swift-story-card flex h-full min-w-0 flex-col gap-3 !p-4 outline-none transition-transform active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-stroke-brand-strong"
    >
      <div className="flex items-center justify-between gap-3">
        <StoryListThumbnail memory={story} className="size-10 shrink-0 rounded-[12px] bg-fill-neutral-weak object-cover" />
        <time dateTime={story.created_at} className="font-rounded text-[13px] text-[var(--swift-text-muted)]">
          {storyDay(story.created_at)}
        </time>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="line-clamp-2 font-rounded text-[17px] font-semibold leading-[22px] text-[var(--swift-text)]">{storyTitle(story)}</p>
        <p className="line-clamp-2 font-rounded text-[14px] leading-5 text-[var(--swift-text-muted)]">{detail}</p>
      </div>
    </Link>
  );
}

export default function RecentStoriesSection({
  layout = "list",
}: {
  /** "cards": three cards in a row, for Swift Home B. */
  layout?: "list" | "cards";
} = {}) {
  // The memories endpoint returns saved stories newest first, excluding drafts and deleted stories.
  const { data, isLoading, error, mutate } = useSWR<StoriesResponse>(
    `${endpoint.memories}?page=1&limit=3&sort=-created_at`,
  );
  const stories = (data?.data?.docs ?? []).slice(0, 3);
  const { open } = useModal();
  const noStories = !isLoading && !error && stories.length === 0;

  return (
    <section
      className="flex min-w-0 flex-col gap-3 sm:gap-4"
      aria-labelledby="recent-stories-heading"
    >
      <header className="flex items-center justify-between gap-3">
        <TypographyH2
          id="recent-stories-heading"
          className="font-garamond text-[28px] font-normal leading-tight text-text-neutral-strong sm:text-[30px]"
        >
          Recent <i className="text-text-neutral-weaker">stories</i>
        </TypographyH2>
        {/* Nothing to see until there's a story, so the link sits disabled. */}
        {noStories ? (
          <span
            aria-disabled="true"
            className="flex min-h-11 cursor-not-allowed items-center font-inter text-sm font-medium text-text-neutral-disabled"
          >
            See all
          </span>
        ) : (
          <Button
            variant="link"
            asChild
            className="min-h-11 px-0 font-inter text-sm font-medium text-text-brand-strong md:text-text-neutral-weak md:hover:text-text-neutral-strong motion-reduce:transform-none motion-reduce:transition-none"
          >
            <Link to="/stories">See all</Link>
          </Button>
        )}
      </header>
      {isLoading ? (
        <div
          aria-label="Loading recent stories"
          role="status"
          className="flex flex-col gap-3"
        >
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="sky-card flex items-center gap-3 rounded-2xl border border-stroke-neutral-weak bg-fill-neutral-weak p-4 md:border-transparent md:bg-[var(--insights-card)]">
              <Skeleton className="size-10 shrink-0 rounded-lg motion-reduce:animate-none" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4 motion-reduce:animate-none" />
                <Skeleton className="h-3 w-24 motion-reduce:animate-none" />
              </div>
            </div>
          ))}
        </div>
      ) : error && !data ? (
        <div role="alert" className="py-6 text-center">
          <TypographyMuted>
            We couldn’t load your stories. Please try again.
          </TypographyMuted>
          <Button
            variant="link"
            onClick={() => void mutate().catch(() => undefined)}
          >
            Try again
          </Button>
        </div>
      ) : stories.length && layout === "cards" ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stories.map((story) => (
            <li key={story._id} className="min-w-0">
              <StoryCard story={story} />
            </li>
          ))}
        </ul>
      ) : stories.length ? (
        <ul className="flex flex-col gap-3">
          {stories.map((story) => (
            <li key={story._id}>
              {/* The same filled card strip as the My Stories list. */}
              <Link
                to={storyDestination(story)}
                className="sky-card flex min-h-11 items-center gap-3 rounded-2xl border border-stroke-neutral-weak bg-fill-neutral-weak p-4 md:border-transparent md:bg-[var(--insights-card)] outline-none transition-colors hover:bg-fill-neutral-weaker md:hover:bg-[color-mix(in_srgb,var(--text-neutral-strong)_6%,var(--insights-card))] focus-visible:ring-2 focus-visible:ring-stroke-brand-strong motion-reduce:transition-none"
              >
                <StoryListThumbnail memory={story} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-inter text-base text-text-neutral-strong">
                    {storyTitle(story)}
                  </p>
                  <time
                    dateTime={story.created_at}
                    className="font-inter text-xs text-text-neutral-weak"
                  >
                    {formatStoryDate(story.created_at)}
                  </time>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="sky-card flex flex-col items-center gap-4 rounded-[16px] border border-stroke-neutral-weak bg-fill-neutral-weaker px-6 py-[51px] text-center">
          <TypographyMuted className="font-inter text-sm text-text-neutral-weak">
            No stories added yet
          </TypographyMuted>
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="rounded-[64px] border-stroke-neutral-weak bg-transparent text-text-neutral-strong"
            onClick={() => open?.("create-memory")}
          >
            <Plus className="size-5 shrink-0" aria-hidden /> Add story
          </Button>
        </div>
      )}
    </section>
  );
}
