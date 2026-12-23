import { useEffect, useId, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useModal } from "@/hooks/use-modal";
import { SwiftTopBar } from "@/components/swift/swift-top-bar";
import type { ConversationPreviewFile } from "@/pages/dashboard/chat/conversation/conversation-assets";
import AudioPreview from "./audio";
import ActionBtn from "./action-btns";
import { backLabel } from "./swift-back-label";

/**
 * A recording in the Swift layout: a page inside the Swift frame, so the top bar and the dock stay.
 * The back button returns to the page it was opened from, which stays as it was underneath.
 */
export function SwiftRecordingPage({
  active,
  files,
  index,
  setIndex,
  onDelete,
  readOnly,
  eyebrow,
  heading,
  meta,
  identicon,
}: {
  active: ConversationPreviewFile;
  files: ConversationPreviewFile[];
  index: number;
  setIndex: Dispatch<SetStateAction<number>>;
  onDelete: (id: string) => void;
  readOnly?: boolean;
  /** What kind of recording it is, shown above a story's title. */
  eyebrow: string | null;
  heading: string;
  meta: string;
  identicon: string;
}) {
  const { state, close } = useModal();
  const onTop = state?.[0]?.name === "file-preview";
  const { pathname, key: locationKey } = useLocation();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const pageRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const closePage = () => close?.("file-preview");

  useLayoutEffect(() => setHost(document.querySelector<HTMLElement>(".swift-shell")), []);
  useEffect(() => {
    // Focus moves to the page, so screen readers start at its title and Tab reaches Back first.
    if (host) pageRef.current?.focus({ preventScroll: true });
  }, [host]);
  // Escape goes back, unless something opened over the page (search, a confirmation) has it.
  useEffect(() => {
    if (!onTop) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]')) return;
      close?.("file-preview");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onTop, close]);
  // The dock goes to other pages; the recording closes so the new page shows.
  const openedAtLocation = useRef(locationKey);
  useEffect(() => {
    if (locationKey === openedAtLocation.current) return;
    close?.("file-preview");
  }, [locationKey, close]);

  if (!host) return null;
  const step = (by: number) => setIndex((value) => Math.max(0, Math.min(files.length - 1, value + by)));

  return createPortal(
    <section ref={pageRef} tabIndex={-1} aria-labelledby={titleId} className="swift-page-layer absolute inset-0 z-[45] flex flex-col outline-none">
      <SwiftTopBar
        className="shrink-0"
        lead={
          <button
            type="button"
            onClick={closePage}
            className="swift-chip flex h-12 max-w-full cursor-pointer items-center gap-1 rounded-full pl-3 pr-5 font-rounded text-[17px] font-semibold text-[var(--swift-text)] transition-transform duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong"
          >
            <ChevronLeft aria-hidden className="size-5 shrink-0" strokeWidth={2.2} />
            <span className="truncate">{backLabel(pathname)}</span>
          </button>
        }
      />
      <div className="swift-under-bar-fade swift-under-dock-fade relative min-h-0 flex-1">
        <div className="hide-scrollbar swift-page-scroll h-full overflow-y-auto px-4 sm:px-6">
          <div className="page-motion mx-auto w-full max-w-[760px] pt-2 sm:pt-4">
            <AudioPreview
              {...active}
              onDelete={onDelete}
              isActive
              identicon={identicon}
              variant="swift"
              heading={
                <div className="page-rise page-rise--heading flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-4">
                    <img
                      src={identicon}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="size-16 shrink-0 rounded-[18px] object-cover"
                    />
                    <div className="min-w-0">
                      {eyebrow ? (
                        <p className="font-rounded text-[13px] font-semibold text-[var(--swift-text-secondary)]">{eyebrow}</p>
                      ) : null}
                      <h1 id={titleId} className="font-garamond text-[32px] font-normal leading-tight text-[var(--swift-text)] sm:text-[40px]">
                        {heading}
                      </h1>
                      {meta ? <p className="font-rounded text-[15px] text-[var(--swift-text-secondary)]">{meta}</p> : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <ActionBtn {...active} onDelete={onDelete} readOnly={readOnly} variant="swift" />
                    {files.length > 1 ? (
                      <>
                        <button type="button" onClick={() => step(-1)} disabled={index === 0} aria-label="Previous file" className="swift-chip flex size-11 cursor-pointer items-center justify-center rounded-full text-[var(--swift-text)] disabled:cursor-default disabled:opacity-40">
                          <ChevronLeft className="size-5" aria-hidden />
                        </button>
                        <button type="button" onClick={() => step(1)} disabled={index === files.length - 1} aria-label="Next file" className="swift-chip flex size-11 cursor-pointer items-center justify-center rounded-full text-[var(--swift-text)] disabled:cursor-default disabled:opacity-40">
                          <ChevronRight className="size-5" aria-hidden />
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              }
            />
          </div>
        </div>
      </div>
    </section>,
    host,
  );
}
