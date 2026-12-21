import type { ComponentProps, KeyboardEventHandler, ReactNode } from "react";
import albumArtwork from "@/assets/image/HD Album story bg memento.webp";
import darkAlbumArtwork from "@/assets/image/HD Album story bg memento dark.webp";
import scenicBackground from "@/assets/image/bg/1.webp";
import paperGrain from "@/assets/image/story-paper-grain.svg";
import pageArtwork from "@/assets/image/album-page-paper.webp";
import darkPageArtwork from "@/assets/image/album-page-paper-dark.webp";
import pageGrain from "@/assets/image/story-paper-grain-page.svg";
import ringArtwork from "@/assets/image/album-ring.webp";
import darkRingArtwork from "@/assets/image/album-ring-dark.webp";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/utility";
import { useModal } from "@/hooks/use-modal";
import { useModalClosing } from "../modal-presence";
import { useTheme } from "@/contexts/theme";
import { AlbumCover } from "./album-cover";

/**
 * Left padding that keeps story text clear of the rings. The full album needed ~246px
 * for its leather spine; the binder below needs ~106px.
 */
export const STORY_PAPER_INSET = "pl-[132px]";

// Each ring is centred on the gap between the pages (56px page + 7px gap).
const RING_POSITIONS = ["top-[14%]", "top-1/2", "top-[86%]"];

/**
 * In place of the leather spine: a strip of the page behind, a gap, then the front page,
 * with three chrome rings crossing from one to the other.
 */
function Binder({ paper, ring }: { paper: string; ring: string }) {
  return (
    <div data-testid="desktop-binder" aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-[63px]">
      <div data-slot="binder-back-page" className="absolute inset-y-0 left-0 w-14 overflow-hidden">
        <img src={paper} alt="" className="size-full object-cover object-right" />
        {/* The page behind sits a little deeper, darkest where the front page overlaps. */}
        <div className="absolute inset-0 bg-black/[0.04] dark:bg-black/25" />
        <div className="absolute inset-y-0 right-0 w-1.5 bg-gradient-to-l from-black/15 to-transparent dark:from-black/40" />
      </div>
      <div
        data-slot="binder-gap"
        className="absolute inset-y-0 left-14 w-[7px] bg-[linear-gradient(90deg,rgba(28,22,16,0.5),rgba(28,22,16,0.72)_55%,rgba(28,22,16,0.4))] dark:bg-[linear-gradient(90deg,rgba(0,0,0,0.55),rgba(0,0,0,0.85)_55%,rgba(0,0,0,0.5))]"
      />
      {RING_POSITIONS.map((position) => (
        <img
          key={position}
          data-slot="binder-ring"
          src={ring}
          alt=""
          className={cn("absolute -left-px w-[120px] max-w-none -translate-y-1/2 drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]", position)}
        />
      ))}
    </div>
  );
}

interface StoryJournalShellProps {
  children: ReactNode;
  sidebar?: ReactNode;
  onKeyDown?: KeyboardEventHandler<HTMLElement>;
  presentation?: "original" | "overlay-b" | "overlay-c" | "page";
  onClose?: () => void;
  onEscapeKeyDown?: ComponentProps<typeof DialogContent>["onEscapeKeyDown"];
  title?: string;
  description?: string;
}

export function StoryJournalShell({
  children,
  sidebar,
  onKeyDown,
  presentation = "original",
  onClose,
  onEscapeKeyDown,
  title = "Add Story",
  description = "Write a story, manage its details, and publish when ready.",
}: StoryJournalShellProps) {
  const { resolvedTheme } = useTheme();
  const { state } = useModal();
  // Closed from the modal stack: close the dialog so it plays its close animation.
  const closing = useModalClosing();
  // Only step back for a modal on top. Insights can wait underneath the viewer.
  // Share's dialog already layers above this one, and stepping back would remount the story.
  const hasStackedModal =
    state.length > 1 &&
    state[0]?.name !== "create-memory" &&
    state[0]?.name !== "view-memory" &&
    state[0]?.name !== "share-memory";
  // The grain's transparent left region follows the WebP's exact source coordinates,
  // so object-cover cropping never puts texture on the leather or chrome.
  const paperTexture = resolvedTheme === "light" ? (
    <img
      data-testid="desktop-paper-grain"
      src={presentation !== "original" ? pageGrain : paperGrain}
      alt=""
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 size-full object-cover object-left-top",
        presentation === "original" && "rounded-l-none rounded-r-[30px]",
      )}
      style={{ opacity: 0.1 }}
    />
  ) : null;

  if (presentation !== "original") {
    // The album's paper without its leather spine, bound by the rings at its left edge.
    const paper = resolvedTheme === "dark" ? darkPageArtwork : pageArtwork;
    const page = <>
      {/* Square, so the panel's own corners clip it: a second radius here can leave gaps. */}
      <img
        data-testid="desktop-album-artwork"
        src={paper}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full object-cover object-left-top"
      />
      {paperTexture}
      <Binder paper={paper} ring={resolvedTheme === "dark" ? darkRingArtwork : ringArtwork} />
      {children}
    </>;
    // Public story links have no app behind them, so the album is the page.
    if (presentation === "page") {
      return (
        <main
          data-testid="desktop-journal-shell"
          data-story-presentation={presentation}
          className="add-story-journal relative mx-auto h-full w-full max-w-[1120px] overflow-hidden rounded-3xl border border-stroke-neutral-weak bg-bg-neutral shadow-2xl"
        >
          {page}
        </main>
      );
    }
    return (
      <Dialog open={!closing} modal={!hasStackedModal} onOpenChange={(open) => { if (!open && !hasStackedModal && !closing) onClose?.(); }}>
        <DialogContent
          data-testid="desktop-journal-shell"
          data-story-presentation={presentation}
          showCloseButton={false}
          overlayClassName={cn("story-overlay-backdrop bg-overlay-backdrop", hasStackedModal ? "z-[90]" : "z-[105]")}
          className={cn("story-overlay-content add-story-journal block p-0", presentation === "overlay-c" ? "album-c-shell" : "h-[min(738px,calc((100dvh-48px)*0.9))] w-[calc(100vw-48px)] max-w-[896px] overflow-hidden rounded-3xl border border-stroke-neutral-weak bg-bg-neutral shadow-2xl sm:max-w-[896px]", hasStackedModal ? "z-[95]" : "z-[110]")}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={onKeyDown}
          onInteractOutside={(event) => { if (hasStackedModal) event.preventDefault(); }}
          onEscapeKeyDown={(event) => {
            if (hasStackedModal) return;
            // The composer owns its draft-aware close guard.
            event.preventDefault();
            event.stopPropagation();
            if (onEscapeKeyDown) onEscapeKeyDown(event);
            else onClose?.();
          }}
        >
          <DialogTitle className="sr-only">{title}</DialogTitle>
          <DialogDescription className="sr-only">{description}</DialogDescription>
          {presentation === "overlay-c" ? <AlbumCover sidebar={sidebar}>{children}</AlbumCover> : page}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <div
      data-testid="desktop-story-environment"
      data-story-journal="true"
      className="absolute inset-0 overflow-auto bg-cover bg-center py-4 pl-0 pr-4 xl:py-9 xl:pl-0 xl:pr-9 min-[1900px]:px-9"
      style={{
        backgroundImage: `linear-gradient(rgba(18, 12, 8, 0.22), rgba(18, 12, 8, 0.22)), url(${scenicBackground})`,
      }}
      onClick={(event) => event.stopPropagation()}
    >
      <main
        data-testid="desktop-journal-shell"
        className="add-story-journal relative mx-0 h-[calc(100dvh-32px)] min-h-[720px] w-full max-w-[1440px] overflow-hidden rounded-l-none rounded-r-[30px] shadow-[0_28px_80px_rgba(20,12,7,0.28)] xl:h-[calc(100dvh-72px)] min-[1900px]:mx-auto"
        onKeyDown={onKeyDown}
      >
        <img
          data-testid="desktop-album-artwork"
          src={resolvedTheme === "dark" ? darkAlbumArtwork : albumArtwork}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full rounded-l-none rounded-r-[30px] object-cover object-left-top"
        />
        {paperTexture}
        {children}
      </main>
    </div>
  );
}
