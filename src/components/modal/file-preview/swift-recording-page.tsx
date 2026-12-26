import { useEffect, useId, useLayoutEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useModal } from "@/hooks/use-modal";
import { setSwiftBack } from "@/components/swift/swift-back";
import type { ConversationPreviewFile } from "@/pages/dashboard/chat/conversation/conversation-assets";
import AudioPreview from "./audio";
import ActionBtn from "./action-btns";
import { backLabel } from "./swift-back-label";

/**
 * A recording in the Swift layout: a page inside the Swift frame, under its top bar, which shows a
 * back button to the page it was opened from (kept as it was underneath). The dock steps aside.
 */
export function SwiftRecordingPage({
  active,
  files,
  index,
  setIndex,
  onDelete,
  readOnly,
  remove,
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
  remove?: (id: string) => Promise<void>;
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
  const closeRef = useRef(() => close?.("file-preview"));
  closeRef.current = () => close?.("file-preview");

  // The page sits in the frame's page area, under the top bar, which carries its back button.
  useLayoutEffect(() => setHost(document.querySelector<HTMLElement>("[data-swift-main]")), []);
  const label = backLabel(pathname);
  useEffect(() => {
    setSwiftBack({ label, onBack: () => closeRef.current() });
    return () => setSwiftBack(null);
  }, [label]);
  useEffect(() => {
    // Focus moves to the page, so screen readers start at its title.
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
    <section ref={pageRef} tabIndex={-1} aria-labelledby={titleId} className="swift-page-layer absolute inset-0 z-[5] outline-none">
      <div className="hide-scrollbar h-full overflow-y-auto px-4 pb-8 sm:px-6">
        <div className="page-motion mx-auto w-full max-w-[720px] pt-1 sm:pt-2">
          <AudioPreview
            {...active}
            onDelete={onDelete}
            isActive
            identicon={identicon}
            variant="swift"
            heading={
              <div className="page-rise page-rise--heading flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <img src={identicon} alt="" referrerPolicy="no-referrer" className="size-12 shrink-0 rounded-[14px] object-cover" />
                  <div className="min-w-0">
                    {eyebrow ? (
                      <p className="font-rounded text-[12px] font-semibold leading-4 text-[var(--swift-text-secondary)]">{eyebrow}</p>
                    ) : null}
                    <h1 id={titleId} className="truncate font-rounded text-[20px] font-semibold leading-7 text-[var(--swift-text)]">
                      {heading}
                    </h1>
                    {meta ? <p className="truncate font-rounded text-[13px] leading-4 text-[var(--swift-text-secondary)]">{meta}</p> : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <ActionBtn {...active} onDelete={onDelete} readOnly={readOnly} remove={remove} variant="swift" />
                  {files.length > 1 ? (
                    <>
                      <button type="button" onClick={() => step(-1)} disabled={index === 0} aria-label="Previous file" className="swift-chip flex size-9 cursor-pointer items-center justify-center rounded-full text-[var(--swift-text)] disabled:cursor-default disabled:opacity-40">
                        <ChevronLeft className="size-4" aria-hidden />
                      </button>
                      <button type="button" onClick={() => step(1)} disabled={index === files.length - 1} aria-label="Next file" className="swift-chip flex size-9 cursor-pointer items-center justify-center rounded-full text-[var(--swift-text)] disabled:cursor-default disabled:opacity-40">
                        <ChevronRight className="size-4" aria-hidden />
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            }
          />
        </div>
      </div>
    </section>,
    host,
  );
}
