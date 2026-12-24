import { Bookmark, BookmarkX, Link2, Share2, SlidersHorizontal, Trash2, TriangleAlert, X } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { memoryActionError } from "@/api/memory-lifecycle";
import { moveMemoryToDeleted } from "@/components/modal/memory/move-memory-to-deleted";
import { bottomSheetClass } from "@/components/ui/bottom-sheet-class";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { usePublicShareGate } from "@/features/sharing/use-public-share-gate";
import { useBookmark } from "@/hooks/use-bookmark";
import { useModal } from "@/hooks/use-modal";
import { cn } from "@/utility";
import type { IMemory } from "@/utility/interface";

const trayClass = "overflow-hidden rounded-2xl bg-fill-neutral-weak";
const rowClass =
  "flex min-h-[52px] w-full items-center gap-3.5 px-4 text-left font-inter text-[15px] leading-[23px] text-text-neutral-strong";
const dividedRowClass = cn(rowClass, "border-t border-stroke-neutral-weak");

/**
 * The mobile app's story options sheet: Share, Copy link, Bookmark, then Edit
 * details (who can see it, tags), then Delete story with a confirmation.
 */
export function StoryActionsSheet({
  memory,
  open,
  onOpenChange,
}: {
  memory: IMemory;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const { open: openModal } = useModal();
  const { toggleBookmark } = useBookmark({
    memoryId: memory._id,
    isBookmarked: memory.bookmarked,
  });
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const shareGate = usePublicShareGate(open ? memory._id : "", { initial: memory });

  const close = () => {
    setConfirmingDelete(false);
    onOpenChange(false);
  };

  const share = () => {
    close();
    openModal("share-memory", { memory });
  };

  const copyLink = () => {
    shareGate.copy(`${window.location.origin}/post/${memory._id}`, "Link copied");
    close();
  };

  const bookmark = () => {
    toggleBookmark();
    close();
  };

  const editDetails = () => {
    close();
    openModal("story-details", { memory });
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await moveMemoryToDeleted(memory._id);
      onOpenChange(false);
      navigate("/stories");
    } catch (error) {
      toast.error(memoryActionError(error, "Couldn't delete this memory. Please try again."));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
    <Sheet open={open} onOpenChange={(next) => { if (!next) close(); }}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className={cn(bottomSheetClass, "px-5 pt-5")}
      >
        <SheetDescription className="sr-only">
          Share, copy the link, bookmark, edit the details of, or delete this story.
        </SheetDescription>
        {confirmingDelete ? (
          <div className="flex flex-col items-center px-1 pb-6 pt-4">
            <SheetTitle className="sr-only">Delete this story?</SheetTitle>
            <TriangleAlert
              className="mb-6 mt-2 size-24 stroke-[var(--bg-neutral-solid)] [&_path]:[fill:var(--fill-warning-strong)]"
              strokeWidth={1.5}
              aria-hidden
            />
            <p aria-hidden className="mb-2.5 px-4 text-center font-garamond text-[22px] leading-[30px] text-text-neutral-strong">
              Delete this story?
            </p>
            <p className="mb-10 text-center font-inter text-[15px] leading-[23px] text-text-neutral-weak">
              You can restore it from Deleted for 14 days.
            </p>
            <div className="flex w-full gap-3">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="h-14 flex-1 rounded-full bg-fill-neutral-weak font-inter text-base font-semibold text-text-neutral-strong"
              >
                Go back
              </button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleting}
                onClick={() => void confirmDelete()}
                className="h-14 flex-1 rounded-full font-inter text-base font-semibold"
              >
                {deleting ? "Deleting…" : "Yes, delete"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="pb-6">
            <div className="mb-5 flex items-center justify-between px-0.5">
              <SheetTitle className="min-w-0 truncate font-garamond text-[22px] font-normal leading-7 text-text-neutral-strong">
                {memory.title?.trim() || "Story options"}
              </SheetTitle>
              <button
                type="button"
                aria-label="Close story options"
                onClick={close}
                className="flex size-11 items-center justify-center rounded-full bg-fill-neutral-weak text-text-neutral-weak"
              >
                <X className="size-4" strokeWidth={2.5} aria-hidden />
              </button>
            </div>
            <div className="flex flex-col gap-3">
              <div className={trayClass}>
                <button type="button" onClick={share} className={rowClass}>
                  <Share2 className="size-5 text-text-neutral-weak" strokeWidth={1.8} aria-hidden />
                  Share
                </button>
                <button type="button" onClick={copyLink} className={dividedRowClass}>
                  <Link2 className="size-5 text-text-neutral-weak" strokeWidth={1.8} aria-hidden />
                  Copy link
                </button>
                <button type="button" onClick={bookmark} className={dividedRowClass}>
                  {memory.bookmarked ? (
                    <BookmarkX className="size-5 text-text-neutral-weak" strokeWidth={1.8} aria-hidden />
                  ) : (
                    <Bookmark className="size-5 text-text-neutral-weak" strokeWidth={1.8} aria-hidden />
                  )}
                  {memory.bookmarked ? "Remove bookmark" : "Add bookmark"}
                </button>
              </div>
              <div className={trayClass}>
                <button type="button" onClick={editDetails} className={rowClass}>
                  <SlidersHorizontal className="size-5 text-text-neutral-weak" strokeWidth={1.8} aria-hidden />
                  Edit details
                </button>
              </div>
              <div className={trayClass}>
                <button
                  type="button"
                  onClick={() => {
                    if (memory.status === "deleted") {
                      close();
                      openModal("delete-memory", { memory });
                    } else setConfirmingDelete(true);
                  }}
                  className={cn(rowClass, "text-text-error-strong")}
                >
                  <Trash2 className="size-5" strokeWidth={1.8} aria-hidden />
                  Delete story
                </button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
    {shareGate.dialog}
    </>
  );
}
