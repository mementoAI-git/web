import { storyDestination } from "@/lib/story-destination";
import { DeletedMemoryStatus } from "./deleted-memory-status";
import DOMPurify from "isomorphic-dompurify";
import { DoubleHeartIcon } from "@/components/icons";
import { ensureLinksOpenInNewTab } from "@/utility";
import { MemoryItemActions } from "./dropdown";
import type { IMemory, IPagination } from "@/utility/interface";
import { Link } from "react-router-dom";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useModal } from "@/hooks/use-modal";
import { cn } from "@/lib/utils";
import { QuickCaptureProcessingBadge } from "@/components/memory/quick-capture-processing-badge";
import { StoriesLoadMore } from "./load-more";
import Spinner from "@/components/spinner";
import VideoThumbnail from "@/components/video-thumbnail";
import { classifyConversationFile } from "@/pages/dashboard/chat/conversation/conversation-assets";

import { PlaySolidIcon } from "@/components/icons";
import { RecordingStrip } from "./recording-card";
import { StoryRowMeta } from "./story-row-meta";
import { formatRecordingClock } from "./recording-clock";
import { storyRecording } from "@/features/recording/story-recording";
import {
  getCardSeed,
  pickBySeed,
  STORY_CARD_BORDER,
} from "./grid-helpers";

const DEFAULT_VIEWPORT_WIDTH = 1280;
const MEDIA_CARD_ASPECTS = ["aspect-[4/5]", "aspect-[5/6]", "aspect-[3/4]", "aspect-square"] as const;

function getStoryKey(memory: IMemory, index: number) {
  return memory._id || `${memory.createdAt || "story"}-${index}`;
}

/** The narrowest a column gets on computers, so a card's lines and its player fit. */
const MIN_COLUMN_WIDTH = 260;
/** The Stories column is 960px wide at most (16px padding each side below that). */
const PAGE_COLUMN_WIDTH = 960;

/**
 * Columns follow the grid's own width, not the window's, since the page is one 960px column:
 * two on phones with tight gutters, then as many columns of at least 260px as fit, at most three
 * (three columns of about 300px across the full 960px).
 */
function getMasonryConfig(gridWidth: number) {
  if (gridWidth < 600) return { columns: 2, gutter: 12 };
  const gutter = 20;
  const fit = Math.floor((gridWidth + gutter) / (MIN_COLUMN_WIDTH + gutter));
  return { columns: Math.max(2, Math.min(3, fit)), gutter };
}

function getStoryCardTitle(memory: IMemory): string {
  if (memory.prompt_type && memory.prompt_text?.trim()) {
    return memory.prompt_text.trim();
  }
  return memory.title;
}

function StoriesGridItem({
  memory,
  isMobile,
  onMeasure,
}: {
  memory: IMemory;
  isMobile: boolean;
  onMeasure?: (node: HTMLElement | null) => void;
}) {
  const { open, push } = useModal();

  const bannerMediaIndex = memory.attachments.findIndex(
    (a) => ["image", "video"].includes(classifyConversationFile(a)),
  );
  const bannerMedia = memory.attachments[bannerMediaIndex];
  // As on mobile: a recording shows as the recording card, and so does a recorded
  // conversation, whose body is its transcript. Clicking it opens the audio player.
  const recordingMedia = storyRecording(memory);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (memory.status === "deleted") { e.preventDefault(); return; }
      if (recordingMedia) {
        e.preventDefault();
        push?.("file-preview", { files: [recordingMedia], title: memory.title, storyId: memory._id });
        return;
      }
      if (!isMobile && !memory.prompt_type) {
        e.preventDefault();
        open("view-memory", { memoryId: memory._id });
      }
    },
    [isMobile, open, push, recordingMedia, memory._id, memory.status, memory.prompt_type, memory.title],
  );
  const storyTitle = getStoryCardTitle(memory);
  const cardSeed = getCardSeed(memory, storyTitle);
  const mediaAspectClass = pickBySeed(MEDIA_CARD_ASPECTS, cardSeed);
  const cardRadiusClass = isMobile ? "rounded-2xl" : "rounded-[20px]";
  // Text and recording cards carry their title inside, so their actions sit in the corner.
  // Photos and videos are the picture, with the title in a caption below.
  const isTextCard = !bannerMedia;
  const hasBody = !recordingMedia && Boolean(memory.body?.replace(/<[^>]*>/g, "").trim());

  const renderMediaCounter = (activeIndex: number) =>
    memory.attachments.length > 1 ? (
      <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-black/70 px-3 py-1.5 font-inter text-sm font-medium text-white backdrop-blur-sm">
        {activeIndex + 1}/{memory.attachments.length}
      </span>
    ) : null;

  const renderContent = () => {
    if (bannerMedia) {
      const isVideo = classifyConversationFile(bannerMedia) === "video";
      return (
        <div
          className={cn(
            "relative w-full overflow-hidden bg-v3-fill-weaker shadow-sm transition-[filter] duration-150 motion-reduce:transition-none group-hover/card:brightness-[0.97]",
            STORY_CARD_BORDER,
            cardRadiusClass,
            mediaAspectClass,
          )}
        >
          <QuickCaptureProcessingBadge
            memory={memory}
            variant="overlay"
            className={memory.attachments.length > 1 ? "top-12" : undefined}
          />
          {renderMediaCounter(bannerMediaIndex)}
          {isVideo ? <VideoThumbnail key={bannerMedia._id} file={bannerMedia} label={storyTitle} memoryId={memory._id} className="h-full w-full object-cover" /> : <img
            src={bannerMedia.url}
            className="h-full w-full object-cover"
            alt={storyTitle}
            loading="lazy"
          />}
          {isVideo ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10 transition-colors duration-150 motion-reduce:transition-none group-hover/card:bg-black/25">
              <div className="rounded-full border border-white/40 bg-white/30 p-3 shadow-lg backdrop-blur-md">
                <PlaySolidIcon className="size-8 text-white" />
              </div>
            </div>
          ) : null}
        </div>
      );
    }

    return (
      <div
        data-slot="story-text-card"
        className={cn(
          "relative flex w-full flex-col overflow-hidden shadow-sm transition-[filter] duration-150 motion-reduce:transition-none group-hover/card:brightness-[0.97]",
          "backdrop-blur-md",
          STORY_CARD_BORDER,
          cardRadiusClass,
          "bg-fill-neutral-weak",
          // Sized by what it holds: title, then the words or the recording, then the date.
          isMobile ? "gap-2 p-3.5" : "gap-3 p-5",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <h4 className={cn("line-clamp-2 pr-9 font-inter font-semibold leading-snug text-v3-text-strong", isMobile ? "text-sm" : "text-base")}>
            {storyTitle}
          </h4>
          <QuickCaptureProcessingBadge memory={memory} variant="inline" />
        </div>

        {recordingMedia ? <RecordingStrip duration={recordingMedia.duration} /> : null}

        {hasBody ? <div
          data-slot="story-text-body"
          className={cn(
            // The title leads and the words sit back. Dark themes' weak text is nearly white, so
            // they step down once more; light themes stay on weak so the text keeps its contrast.
            "font-inter leading-relaxed text-text-neutral-weak dark:text-text-neutral-weaker [&_a]:underline",
            "[&_:is(b,strong)]:font-medium [&_:is(b,strong)]:text-text-neutral-strong dark:[&_:is(b,strong)]:text-text-neutral-weak",
            isMobile ? "text-xs line-clamp-5" : "text-sm line-clamp-6",
          )}
          dangerouslySetInnerHTML={{
            __html: ensureLinksOpenInNewTab(DOMPurify.sanitize(memory?.body || "")),
          }}
        /> : null}

        <StoryRowMeta
          memory={memory}
          hideRecording={Boolean(recordingMedia)}
          className={cn("font-inter text-text-neutral-weaker", isMobile ? "text-[11px]" : "text-xs", hasBody || recordingMedia ? "mt-1" : undefined)}
        />

      </div>
    );
  };

  return (
    <article
      ref={onMeasure}
      className="group/card relative w-full"
    >
      <Link
        to={storyDestination(memory)}
        className={cn("block outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong", cardRadiusClass)}
        onClick={handleClick}
        aria-disabled={memory.status === "deleted" || undefined}
        aria-label={recordingMedia
          ? `Open recording: ${storyTitle}, ${formatRecordingClock(recordingMedia.duration)}`
          : `Open story: ${storyTitle}`}
      >
        <div className={cn("relative overflow-hidden", cardRadiusClass)}>
          {renderContent()}
          <div
            data-slot="story-hover-overlay"
            className={cn("pointer-events-none absolute inset-0 bg-black/20 opacity-0 transition-opacity duration-150 motion-reduce:transition-none group-hover/card:opacity-100", cardRadiusClass)}
            aria-hidden
          />
        </div>
      </Link>

      {isTextCard ? (
        <div
          data-slot="story-card-menu"
          className={cn("absolute z-10 [&_button]:text-text-neutral-weaker", isMobile ? "right-1.5 top-1.5" : "right-3 top-3.5")}
        >
          <MemoryItemActions memory={memory} trigger="horizontal" />
        </div>
      ) : (
        <div
          data-slot="story-card-caption"
          className={cn("mt-2.5 flex items-start px-0.5", isMobile ? "gap-1" : "gap-3")}
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-left font-inter text-sm font-semibold leading-snug text-v3-text-strong">
              {storyTitle}
            </p>
            <StoryRowMeta memory={memory} className="mt-0.5 font-inter text-xs text-text-neutral-weaker" />
          </div>
          <div data-slot="story-card-menu" className="shrink-0 [&_button]:text-text-neutral-weaker">
            <MemoryItemActions memory={memory} trigger="horizontal" />
          </div>
        </div>
      )}
      {memory.status === "deleted" && <div className="mt-1 px-0.5"><DeletedMemoryStatus memory={memory} showDeletedAt /></div>}
    </article>
  );
}

interface StoriesGridProps {
  data?: IPagination<IMemory>;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onLoadMore?: () => void;
  onRetry?: () => void;
}

export default function StoriesGrid({
  data,
  hasMore = false,
  isLoadingMore = false,
  onLoadMore,
  onRetry,
}: StoriesGridProps) {
  const [viewportWidth, setViewportWidth] = useState(
    () => typeof window !== "undefined" ? window.innerWidth : DEFAULT_VIEWPORT_WIDTH,
  );
  const [measuredHeights, setMeasuredHeights] = useState<Record<string, number>>({});
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const observedNodesRef = useRef(new Map<string, HTMLElement>());
  const stories = useMemo(() => data?.docs ?? [], [data?.docs]);
  const gridRef = useRef<HTMLDivElement>(null);
  const [gridWidth, setGridWidth] = useState(0);
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    setGridWidth(grid.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setGridWidth(Math.round(entry.contentRect.width)));
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);
  // Before it's measured (and in tests, which have no layout): the page column's width.
  const { columns: columnsCount, gutter } = getMasonryConfig(
    gridWidth || Math.min(viewportWidth - 32, PAGE_COLUMN_WIDTH),
  );
  const isMobile = viewportWidth < 640;
  useEffect(() => {
    const check = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      setMeasuredHeights((prev) => {
        let next = prev;

        for (const entry of entries) {
          const key = entry.target.getAttribute("data-story-key");
          if (!key) continue;

          const height = Math.ceil(entry.contentRect.height);
          if (prev[key] === height) continue;

          if (next === prev) {
            next = { ...prev };
          }
          next[key] = height;
        }

        return next;
      });
    });

    resizeObserverRef.current = observer;

    for (const node of observedNodesRef.current.values()) {
      observer.observe(node);
    }

    return () => {
      observer.disconnect();
      resizeObserverRef.current = null;
    };
  }, []);

  const registerMeasuredNode = useCallback((key: string, node: HTMLElement | null) => {
    const observer = resizeObserverRef.current;
    const previousNode = observedNodesRef.current.get(key);

    if (previousNode && observer) {
      observer.unobserve(previousNode);
    }

    if (!node) {
      observedNodesRef.current.delete(key);
      return;
    }

    node.setAttribute("data-story-key", key);
    observedNodesRef.current.set(key, node);
    observer?.observe(node);

    const height = Math.ceil(node.getBoundingClientRect().height);
    setMeasuredHeights((prev) => prev[key] === height ? prev : { ...prev, [key]: height });
  }, []);

  const storiesByColumn = useMemo(() => {
    const columns = Array.from({ length: columnsCount }, () => [] as Array<{
      memory: IMemory;
      key: string;
    }>);
    const columnHeights = Array(columnsCount).fill(0);

    stories.forEach((memory, index) => {
      const key = getStoryKey(memory, index);
      const measuredHeight = measuredHeights[key];
      const targetColumnIndex =
        measuredHeight == null
          ? index % columnsCount
          : columnHeights.indexOf(Math.min(...columnHeights));

      columns[targetColumnIndex].push({ memory, key });
      columnHeights[targetColumnIndex] += measuredHeight ?? 0;
    });

    return columns;
  }, [columnsCount, measuredHeights, stories]);

  if (stories.length === 0 && !isLoadingMore) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-v3-fill-weaker">
          <DoubleHeartIcon className="size-8 stroke-2 text-v3-text-weaker" />
        </div>
        <h3 className="mb-2 text-lg font-semibold text-v3-text-strong">No stories yet</h3>
        <p className="max-w-xs text-sm text-v3-text-weak">
          Start creating your first story to see it here.
        </p>
      </div>
    );
  }

  return (
    <div ref={gridRef} className="flex w-full flex-col gap-6">
      {stories.length > 0 ? (
        <div
          className="flex w-full items-start"
          style={{ gap: `${gutter}px` }}
        >
          {storiesByColumn.map((column, columnIndex) => (
            <div
              key={`stories-column-${columnIndex}`}
              className="flex min-w-0 flex-1 flex-col"
              style={{ gap: `${gutter}px` }}
            >
              {column.map(({ memory, key }) => (
                <StoriesGridItem
                  key={key}
                  memory={memory}
                  isMobile={isMobile}
                  onMeasure={(node) => registerMeasuredNode(key, node)}
                />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex min-h-48 items-center justify-center">
          <Spinner loading />
        </div>
      )}

      <StoriesLoadMore
        slot="stories-grid-load-more"
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={onLoadMore}
        onRetry={onRetry}
      />
    </div>
  );
}
