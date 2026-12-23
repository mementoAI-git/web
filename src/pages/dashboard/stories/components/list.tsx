import { cn } from "@/lib/utils";
import { storyPeriod } from "./story-period";
import { STORY_CARD_BORDER } from "./grid-helpers";
import { storyDestination } from "@/lib/story-destination";
import { DeletedMemoryStatus } from "./deleted-memory-status";
import { QuickCaptureProcessingBadge } from "@/components/memory/quick-capture-processing-badge";
import { MemoryItemActions } from "./dropdown";
import { StoryListThumbnail } from "./list-thumbnail";
import type { IMemory, IPagination } from "@/utility/interface";
import { StoryRowMeta } from "./story-row-meta";
import { useNavigate } from "react-router-dom";
import { useModal } from "@/hooks/use-modal";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";

function getStoryRowTitle(memory: IMemory): string {
  if (memory.prompt_type && memory.prompt_text?.trim()) {
    return memory.prompt_text.trim();
  }
  return memory.title;
}

/**
 * One story as a row in a grouped list, as in iOS Mail or Notes: phones open the story page,
 * wider screens the story viewer. Swift takes its own surface colours.
 */
function StoryCard({ memory, swift = false }: { memory: IMemory; swift?: boolean }) {
  const navigate = useNavigate();
  const { open } = useModal();
  const rowTitle = getStoryRowTitle(memory);
  const openStory = () => {
    if (memory.status === "deleted") return;
    if (window.innerWidth < 640 || memory.prompt_type) navigate(storyDestination(memory));
    else open?.("view-memory", { memoryId: memory._id });
  };

  return (
    <article
      className={cn(
        "group/story cursor-pointer px-4 py-3 transition-colors focus-visible:outline-none motion-reduce:transition-none",
        swift
          ? "hover:bg-[var(--swift-soft)] focus-visible:bg-[var(--swift-soft)] active:bg-[var(--swift-soft)]"
          : "hover:bg-fill-neutral-weaker focus-visible:bg-fill-neutral-weaker active:bg-fill-neutral-weaker",
      )}
      onClick={openStory}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openStory();
        }
      }}
    >
      <div className="flex items-center gap-3">
        <StoryListThumbnail memory={memory} />

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="min-w-0 truncate font-inter text-[15px] font-medium leading-snug text-v3-text-strong">
              {rowTitle}
            </h3>
            <QuickCaptureProcessingBadge memory={memory} />
          </div>
          {memory.status === "deleted" ? <div className="mt-1"><DeletedMemoryStatus memory={memory} showDeletedAt /></div> : <StoryRowMeta memory={memory} className="mt-0.5 font-inter text-[13px] text-v3-text-weaker" />}
        </div>

        <div
          className={cn(
            // A plain ⋯ that shows on hover or focus, and stays while its menu is open.
            // Touch screens have no hover, so it always shows there.
            "-mr-1 shrink-0 opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/story:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100",
            swift ? "text-[var(--swift-text)] [&_button]:text-[var(--swift-text)]" : "text-v3-text-strong [&_button]:text-v3-text-strong",
          )}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <MemoryItemActions memory={memory} trigger="horizontal" />
        </div>
      </div>
    </article>
  );
}

/** Stories in order, split into their periods. Stories arrive newest first, so periods do too. */
function groupByPeriod(docs: IMemory[]) {
  const groups: { label: string; stories: IMemory[] }[] = [];
  for (const memory of docs) {
    const label = storyPeriod(memory.created_at);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.stories.push(memory);
    else groups.push({ label, stories: [memory] });
  }
  return groups;
}

type StoriesListProps = {
  data?: Pick<IPagination<IMemory>, "docs">;
  loading?: boolean;
  emptyState?: React.ReactNode;
};

export function StoriesList({
  data,
  loading = false,
  emptyState,
}: StoriesListProps) {
  const docs = data?.docs ?? [];
  const showEmpty = !loading && docs.length === 0;
  const swift = useIsSwiftLayout();

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className={cn("h-[74px] animate-pulse rounded-2xl bg-v3-fill-weaker", STORY_CARD_BORDER)}
            />
          ))
        ) : showEmpty ? (
          emptyState
        ) : (
          <div className="flex flex-col gap-6">
            {groupByPeriod(docs).map(({ label, stories }) => (
              <section key={label} aria-label={label} className="flex flex-col gap-2">
                <h2
                  className={cn(
                    "px-4 text-[13px] font-medium leading-[18px]",
                    swift ? "font-rounded text-[var(--swift-text-secondary)]" : "font-inter text-v3-text-weak",
                  )}
                >
                  {label}
                </h2>
                <div
                  className={cn(
                    "overflow-hidden",
                    swift
                      ? "swift-card swift-card-rows !p-0"
                      : cn("rounded-2xl bg-fill-neutral-weak [&>*+*]:border-t [&>*+*]:border-stroke-neutral-weak", STORY_CARD_BORDER),
                  )}
                >
                  {stories.map((memory) => <StoryCard key={memory._id} memory={memory} swift={swift} />)}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
