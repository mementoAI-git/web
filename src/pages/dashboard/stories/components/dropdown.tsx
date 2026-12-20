import { useRef, useState, type Ref } from "react";
import { restoreMemory, memoryActionError } from "@/api/memory-lifecycle";
import { canRestoreMemory } from "./memory-recovery";
import "@/components/motion/navigation-motion.css";
import { useModal } from "@/hooks/use-modal";
import type { IMemory } from "@/utility/interface";
import { useBookmark } from "@/hooks/use-bookmark";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { FilterIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import {
  BookmarkIcon,
  BookmarkMinusIcon,
  EllipsisIcon,
  EllipsisVerticalIcon,
  InfoIcon,
  Link2Icon,
  MessageCircleIcon,
  RotateCcwIcon,
  Share2Icon,
  SlidersHorizontalIcon,
  Trash2Icon,
} from "lucide-react";
import { usePublicShareGate } from "@/features/sharing/use-public-share-gate";

const FILTER_LABELS = {
  all: "All",
  bookmarked: "Bookmarked",
  deleted: "Deleted",
};

/**
 * A story's ••• menu, matching the mobile app: Share, Copy link and Bookmark,
 * then Edit details (who can see it, tags), then Delete story. A story in
 * Deleted offers Restore story and Delete permanently instead. The story
 * reader adds Discuss and Story details, which it keeps out of its header.
 */
export function MemoryItemActions({
  memory,
  trigger = "vertical",
  onShare,
  onDelete,
  triggerRef,
  onDiscuss,
  onDetails,
}: {
  memory: IMemory;
  trigger?: "horizontal" | "vertical";
  onShare?: () => void;
  onDelete?: () => void;
  triggerRef?: Ref<HTMLButtonElement>;
  /** Talk this story through with your Memento. */
  onDiscuss?: () => void;
  /** Show the story's details (who can see it, overview, tags). */
  onDetails?: () => void;
}) {
  const openingOverlayRef = useRef(false);
  const { open, push } = useModal();
  const [restoring, setRestoring] = useState(false);
  const restoringRef = useRef(false);
  // Loads the story fresh once the menu has been opened, so Copy link knows
  // who can see it now; a list doesn't fetch every story up front.
  const [menuOpened, setMenuOpened] = useState(false);
  const shareGate = usePublicShareGate(menuOpened ? memory._id : "", { initial: memory });
  const { toggleBookmark } = useBookmark({
    memoryId: memory._id,
    isBookmarked: memory.bookmarked,
  });

  const handleRestore = async () => {
    if (restoringRef.current) return;
    restoringRef.current = true;
    setRestoring(true);
    try {
      await restoreMemory(memory._id);
      toast.dismiss(`memory-deleted:${memory._id}`);
      toast.success("Story restored");
    } catch (error) {
      toast.error(
        memoryActionError(
          error,
          "Couldn't restore this story. Please try again.",
        ),
      );
    } finally {
      restoringRef.current = false;
      setRestoring(false);
    }
  };

  const isDeleted = memory.status === "deleted";
  // Opened over the story when it is open, so closing returns to it.
  const openOverlay = (name: string) => {
    openingOverlayRef.current = true;
    (push ?? open)(name, { memory });
  };

  return (
    <>
    <DropdownMenu onOpenChange={(next) => next && setMenuOpened(true)}>
      <DropdownMenuTrigger asChild>
        <Button
          ref={triggerRef}
          variant={trigger === "horizontal" ? "ghost" : "outline"}
          size="icon-sm"
          aria-label="Story actions"
        >
          {trigger === "horizontal" ? (
            <EllipsisIcon data-icon="inline-start" />
          ) : (
            <EllipsisVerticalIcon data-icon="inline-start" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="navigation-menu z-[250] border border-stroke-neutral-weak bg-popover text-text-neutral-strong"
        onCloseAutoFocus={(event) => {
          if (openingOverlayRef.current) {
            event.preventDefault();
            openingOverlayRef.current = false;
          }
        }}
      >
        <DropdownMenuGroup>
          {isDeleted ? (
            <DropdownMenuItem
              disabled={restoring || !canRestoreMemory(memory)}
              onSelect={() => void handleRestore()}
            >
              <RotateCcwIcon />
              {restoring ? "Restoring…" : "Restore story"}
            </DropdownMenuItem>
          ) : (
            <>
              {onDiscuss ? (
                <DropdownMenuItem onSelect={onDiscuss}>
                  <MessageCircleIcon />
                  Discuss
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem
                onSelect={() => {
                  if (onShare) {
                    openingOverlayRef.current = true;
                    onShare();
                  } else openOverlay("share-memory");
                }}
              >
                <Share2Icon />
                Share
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => shareGate.copy(`${window.location.origin}/post/${memory._id}`, "Link copied")}
              >
                <Link2Icon />
                Copy link
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={toggleBookmark}>
                {memory.bookmarked ? <BookmarkMinusIcon /> : <BookmarkIcon />}
                {memory.bookmarked ? "Remove bookmark" : "Add bookmark"}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuGroup>
        {isDeleted ? null : (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {onDetails ? (
                <DropdownMenuItem
                  onSelect={() => {
                    openingOverlayRef.current = true;
                    onDetails();
                  }}
                >
                  <InfoIcon />
                  Story details
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={() => openOverlay("story-details")}>
                <SlidersHorizontalIcon />
                Edit details
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              if (onDelete) {
                openingOverlayRef.current = true;
                onDelete();
              } else openOverlay("delete-memory");
            }}
          >
            <Trash2Icon />
            {isDeleted ? "Delete permanently" : "Delete story"}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
    {shareGate.dialog}
    </>
  );
}

interface MemoryListFilterProps {
  value?: "all" | "bookmarked" | "deleted";
  onChange: (v: "all" | "bookmarked" | "deleted") => void;
}

export function MemoryListFilter({
  value = "all",
  onChange,
}: MemoryListFilterProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full border-v3-stroke-weak bg-white text-v3-text-strong hover:bg-v3-fill-weaker font-inter text-sm"
        >
          <FilterIcon className="size-4 mr-1.5" />
          Filter: {FILTER_LABELS[value]}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="navigation-menu w-36 rounded-lg border border-v3-stroke-weak bg-popover p-0.5 text-popover-foreground shadow-md"
      >
        {(Object.keys(FILTER_LABELS) as Array<keyof typeof FILTER_LABELS>).map(
          (key) => (
            <DropdownMenuItem
              key={key}
              onClick={() => onChange(key)}
              className={cn(
                "cursor-pointer rounded-md px-2 py-1.5 text-xs",
                value === key
                  ? "bg-v3-fill-weaker text-v3-text-strong"
                  : "text-v3-text-weak focus:bg-v3-fill-weaker focus:text-v3-text-strong",
              )}
            >
              <span
                className={cn(
                  "mr-1.5 flex size-3.5 items-center justify-center",
                  value === key && "text-v3-brand-strong",
                )}
              >
                {value === key && "✓"}
              </span>
              {FILTER_LABELS[key]}
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
