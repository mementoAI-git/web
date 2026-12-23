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

/** One story as a card strip: phones open the story page, wider screens the story viewer. */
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
        swift
          // Swift: a row in one grouped list, as in iOS Mail or Notes, not a card of its own.
          ? "group/story cursor-pointer px-4 py-3 transition-colors hover:bg-[var(--swift-soft)] focus-visible:bg-[var(--swift-soft)] focus-visible:outline-none active:bg-[var(--swift-soft)] motion-reduce:transition-none"
          : cn("cursor-pointer rounded-2xl bg-fill-neutral-weak p-4 transition-colors hover:bg-fill-neutral-weaker focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong active:bg-fill-neutral-weaker motion-reduce:transition-none", STORY_CARD_BORDER),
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
            <h3 className={cn("min-w-0 truncate font-inter text-[15px] leading-snug text-v3-text-strong", swift ? "font-medium" : "font-semibold")}>
              {rowTitle}
            </h3>
            <QuickCaptureProcessingBadge memory={memory} />
          </div>
          {memory.status === "deleted" ? <div className="mt-1"><DeletedMemoryStatus memory={memory} showDeletedAt /></div> : <StoryRowMeta memory={memory} className={swift ? "mt-0.5 font-inter text-[13px] text-v3-text-weaker" : "mt-1 font-inter text-[11px] uppercase tracking-[0.12em] text-v3-text-weaker"} />}
        </div>

        <div
          className={cn(
            "-mr-1 shrink-0",
            // Swift: a plain ⋯ that shows on hover or focus, and stays while its menu is open.
            // Touch screens have no hover, so it always shows there.
            swift &&
              "text-[var(--swift-text)] [&_button]:text-[var(--swift-text)] opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover/story:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100",
          )}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
          <MemoryItemActions memory={memory} trigger={swift ? "horizontal" : "vertical"} />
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
          swift ? (
            <div className="flex flex-col gap-6">
              {groupByPeriod(docs).map(({ label, stories }) => (
                <section key={label} aria-label={label} className="flex flex-col gap-2">
                  <h2 className="px-4 font-rounded text-[13px] font-medium leading-[18px] text-[var(--swift-text-secondary)]">{label}</h2>
                  <div className="swift-card swift-card-rows overflow-hidden !p-0">
                    {stories.map((memory) => <StoryCard key={memory._id} memory={memory} swift />)}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            docs.map((memory) => <StoryCard key={memory._id} memory={memory} />)
          )
        )}
      </div>
    </div>
  );
}
