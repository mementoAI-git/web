import { displayFileName, friendlyFileName, isVoiceConversationName, recordedAtFromName, voiceNoteLabel } from "@/utility/file-label";
import FocusTrap from "focus-trap-react";
import dayjs from "dayjs";
import { ChevronLeft, ChevronRight, FileText, Mic } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useModal } from "@/hooks/use-modal";
import { classifyConversationFile, type ConversationPreviewFile } from "@/pages/dashboard/chat/conversation/conversation-assets";
import VideoPreview from "./video";
import AudioPreview from "./audio";
import ImagePreview from "./image";
import ActionBtn from "./action-btns";
import DocumentPreview from "./document";
import { getDocumentKind } from "./document-kind";
import { useLocation } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DashboardOverlayFrame } from "@/pages/dashboard/component/dashboard-overlay-frame";
import { DashboardHeader } from "@/pages/dashboard/component/dashboard-header";
import { overlayTitleClass } from "@/pages/dashboard/component/overlay-title";
import { isSkyCardPage } from "@/pages/dashboard/component/sky-card-page";
import { getQuestionIdenticonUrl } from "@/features/explore/question-identicon";
import { SwiftRecordingPage } from "./swift-recording-page";
import { useSignedMediaAccess } from "@/features/media/signed-media-access";
import { UserAvatar } from "@/components/user-avatar";
import { useUser } from "@/hooks/use-fetcher";
import { useDigitalMind } from "@/features/chat/digital-mind";
import { getProfileAvatarUrl } from "@/utility/profile-avatar";
import type { IUser } from "@/utility/interface";

export interface FilePreviewItemBase extends ConversationPreviewFile {
  onDelete: (id: string) => void;
  readOnly?: boolean;
  /** Deletes the file somewhere other than a story, such as a chat message. */
  remove?: (id: string) => Promise<void>;
}

export interface FilePreviewItem extends FilePreviewItemBase { isActive?: boolean }

interface FilePreviewProps {
  /**
   * `title`: the story's title, shown as the heading of a recording's page.
   * `storyId`: seeds the recording's identicon, so it matches the story's thumbnail.
   */
  data: {
    files: ConversationPreviewFile[];
    startIndex?: number;
    readOnly?: boolean;
    title?: string;
    storyId?: string;
    /** A chat message's files: how to delete one. Without it, Delete removes the file from its story. */
    onDeleteFile?: (id: string) => Promise<void>;
  };
}

/** When a recording was made: from its name, else when it was saved or shared. */
function recordedAt(file: ConversationPreviewFile): Date | null {
  const fromName = recordedAtFromName(file.name);
  const raw = fromName ?? (file as { created_at?: string }).created_at ?? file.sharedAt;
  if (raw === undefined || raw === null) return null;
  const date = dayjs(raw);
  return date.isValid() ? date.toDate() : null;
}

const clampIndex = (value: number, length: number) =>
  Math.max(0, Math.min(value, Math.max(0, length - 1)));

export default function FilePreview({ data, swift = false }: FilePreviewProps & {
  /** Swift: a recording opens as a page inside the Swift frame, keeping its top bar and dock. */
  swift?: boolean;
}) {
  const [files, setFiles] = useState<ConversationPreviewFile[]>(data.files);
  const [index, setIndex] = useState(() => clampIndex(data.startIndex ?? 0, data.files.length));
  const { close } = useModal();
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      const target = returnFocusRef.current;
      if (target?.isConnected) requestAnimationFrame(() => target.focus());
    };
  }, []);

  useEffect(() => {
    setFiles(data.files);
    setIndex(clampIndex(data.startIndex ?? 0, data.files.length));
  }, [data.files, data.startIndex]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!files[index] || event.defaultPrevented || getDocumentKind(files[index]) === "pdf") return;
      if (event.target instanceof HTMLElement && event.target.closest("[data-document-content], input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "ArrowLeft") setIndex((value) => clampIndex(value - 1, files.length));
      if (event.key === "ArrowRight") setIndex((value) => clampIndex(value + 1, files.length));
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [files, index]);

  const active = files[index];
  const kind = useMemo(() => active ? classifyConversationFile(active) : "document", [active]);
  const handleDelete = (id: string) => {
    const remainingFiles = files.filter((file) => file._id !== id);
    if (!remainingFiles.length) {
      close?.("file-preview");
      return;
    }
    setFiles(remainingFiles);
    setIndex((value) => clampIndex(value, remainingFiles.length));
  };

  if (!active) return null;
  const sharedLabel = active.sharedAt && dayjs(active.sharedAt).isValid()
    ? `Shared ${dayjs(active.sharedAt).format("MMM D, YYYY [at] h:mm A")}`
    : null;

  // Recordings open as a full page, like My plan: the player beside its transcript.
  if (kind === "audio" && swift) {
    const { eyebrow, heading, meta } = recordingHeading(active, data.title, sharedLabel);
    return (
      <SwiftRecordingPage
        active={active}
        files={files}
        index={index}
        setIndex={setIndex}
        onDelete={handleDelete}
        readOnly={data.readOnly}
        remove={data.onDeleteFile}
        eyebrow={eyebrow}
        heading={heading}
        meta={meta}
        identicon={getQuestionIdenticonUrl(data.storyId || active._id || active.name)}
      />
    );
  }
  if (kind === "audio") {
    return (
      <RecordingPage
        active={active}
        files={files}
        index={index}
        setIndex={setIndex}
        onDelete={handleDelete}
        readOnly={data.readOnly}
        remove={data.onDeleteFile}
        storyTitle={data.title}
        identicon={getQuestionIdenticonUrl(data.storyId || active._id || active.name)}
        sharedLabel={sharedLabel}
      />
    );
  }

  const title = friendlyFileName(active.name, kind === "image" ? "Photo" : kind === "video" ? "Video" : "File");
  const sharedOn = active.sharedAt && dayjs(active.sharedAt).isValid()
    ? dayjs(active.sharedAt).format(dayjs(active.sharedAt).year() === dayjs().year() ? "MMM D [at] h:mm A" : "MMM D, YYYY [at] h:mm A")
    : null;
  const navButton = "overlay-control overlay-control-on-media absolute top-1/2 z-20 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-text-inverse-strong/10 text-text-inverse-strong backdrop-blur-sm transition-opacity disabled:pointer-events-none disabled:opacity-0";
  const strip = files.length > 1;

  return (
    <FocusTrap focusTrapOptions={{ initialFocus: "[data-viewer-close]", escapeDeactivates: false, clickOutsideDeactivates: false }}>
      <section role="dialog" aria-modal="true" aria-label={`Preview ${title}`} className="fixed inset-0 z-50 overflow-hidden bg-overlay-media-backdrop" onClick={(event) => {
        event.stopPropagation();
        if (event.target instanceof Element && !event.target.closest("[data-viewer-content], button")) close?.("file-preview");
      }}>
        <header data-viewer-content className="absolute inset-x-0 top-0 z-30 flex h-16 items-center gap-3 border-b border-stroke-neutral-weak bg-bg-neutral-solid px-4 text-text-neutral-strong sm:px-6">
          <ViewerOwner when={sharedOn} />
          <ActionBtn {...active} onDelete={handleDelete} readOnly={data.readOnly || active.readOnly} remove={data.onDeleteFile} />
        </header>

        <div className={`absolute inset-x-0 top-16 flex items-center justify-center px-16 py-6 sm:px-24 sm:py-10 ${strip ? "bottom-[84px]" : "bottom-0"}`}>
          <div data-viewer-content className="contents">
          {kind === "video" ? <VideoPreview {...active} onDelete={handleDelete} isActive />
            : kind === "image" ? <ImagePreview {...active} alt={title} onDelete={handleDelete} />
              : <DocumentPreview key={`${active._id}:${active.url}`} {...active} onDelete={handleDelete} />}
          </div>
        </div>

        {strip ? <>
          <button type="button" onClick={() => setIndex((value) => clampIndex(value - 1, files.length))} disabled={index === 0} aria-label="Previous file" className={`${navButton} left-3 sm:left-6`}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" onClick={() => setIndex((value) => clampIndex(value + 1, files.length))} disabled={index === files.length - 1} aria-label="Next file" className={`${navButton} right-3 sm:right-6`}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
          <nav data-viewer-content aria-label="All files" className="hide-scrollbar absolute inset-x-0 bottom-0 z-20 flex h-[84px] items-center gap-2 overflow-x-auto border-t border-stroke-neutral-weak bg-bg-neutral-solid px-4 sm:px-6">
            {files.map((file, thumbIndex) => (
              <ViewerThumb
                key={file._id || `${file.name}-${thumbIndex}`}
                file={file}
                label={`Show ${friendlyFileName(file.name, "file")} (${thumbIndex + 1} of ${files.length})`}
                current={thumbIndex === index}
                onSelect={() => setIndex(thumbIndex)}
              />
            ))}
          </nav>
        </> : null}
      </section>
    </FocusTrap>
  );
}

/** Who the file belongs to, as WhatsApp shows the chat: your Memento, with your photo. */
function ViewerOwner({ when }: { when: string | null }) {
  const { data } = useUser();
  const user = (data as { data?: IUser } | undefined)?.data;
  const mind = useDigitalMind(user?._id);
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <UserAvatar alt="" size="md" userId={user?._id} name={mind.name} src={getProfileAvatarUrl(user)} className="!size-9 shrink-0" />
      <span className="min-w-0">
        <strong className="block truncate font-geist text-sm font-semibold">{mind.name}</strong>
        {when ? <span className="block truncate font-inter text-xs text-text-neutral-weak">{when}</span> : null}
      </span>
    </div>
  );
}

/** A small preview in the strip along the bottom; the open one is ringed. */
function ViewerThumb({ file, label, current, onSelect }: { file: ConversationPreviewFile; label: string; current: boolean; onSelect: () => void }) {
  const kind = classifyConversationFile(file);
  const { src, onError } = useSignedMediaAccess(file);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (current) ref.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [current]);
  return (
    <button
      ref={ref}
      type="button"
      onClick={onSelect}
      aria-label={label}
      aria-current={current ? "true" : undefined}
      className={`relative size-14 shrink-0 overflow-hidden rounded-lg bg-fill-neutral-weak transition-opacity ${current ? "ring-2 ring-fill-brand-strong ring-offset-2 ring-offset-bg-neutral-solid" : "opacity-60 hover:opacity-100"}`}
    >
      {kind === "image" ? <img src={src} onError={onError} alt="" className="size-full object-cover" />
        : kind === "video" ? <video src={src} onError={onError} muted preload="metadata" className="size-full object-cover" />
          : <span className="flex size-full items-center justify-center text-icon-neutral-weak">{kind === "audio" ? <Mic className="size-5" /> : <FileText className="size-5" />}</span>}
    </button>
  );
}

/** A recording's title, what kind it is, and when it was made. */
function recordingHeading(active: ConversationPreviewFile, rawTitle: string | undefined, sharedLabel: string | null) {
  const conversation = isVoiceConversationName(active.name);
  const voice = Boolean(voiceNoteLabel(active.name));
  const kind = voice ? (conversation ? "Voice conversation" : "Voice note") : "Audio";
  const storyTitle = rawTitle?.trim() && rawTitle.trim() !== "Untitled Memory" ? rawTitle.trim() : null;
  const heading = storyTitle || (voice ? kind : displayFileName(active.name) || "Audio");
  const at = recordedAt(active);
  const when = at ? dayjs(at).format(dayjs(at).year() === dayjs().year() ? "MMM D [at] h:mm A" : "MMM D, YYYY [at] h:mm A") : null;
  const meta = [when ?? sharedLabel, conversation ? "with your Memento" : null].filter(Boolean).join(" · ");
  return { eyebrow: heading === kind ? null : kind, heading, meta };
}

/** A recording as a full page, like My plan: the player beside its transcript. */
function RecordingPage({
  active,
  files,
  index,
  setIndex,
  onDelete: handleDelete,
  readOnly,
  remove,
  storyTitle: rawTitle,
  sharedLabel,
  identicon,
}: {
  active: ConversationPreviewFile;
  files: ConversationPreviewFile[];
  index: number;
  setIndex: React.Dispatch<React.SetStateAction<number>>;
  onDelete: (id: string) => void;
  readOnly?: boolean;
  remove?: (id: string) => Promise<void>;
  storyTitle?: string;
  sharedLabel: string | null;
  identicon: string;
}) {
  const { close, open: openModal } = useModal();
  const { pathname, key: locationKey } = useLocation();
  const closePage = () => close?.("file-preview");
  // The frame's sidebar can navigate, and the new page would stay hidden behind this.
  const openedAtLocation = useRef(locationKey);
  useEffect(() => {
    if (locationKey === openedAtLocation.current) return;
    openedAtLocation.current = locationKey;
    close?.("file-preview");
  }, [locationKey, close]);
  const conversation = isVoiceConversationName(active.name);
  const voice = Boolean(voiceNoteLabel(active.name));
  const storyTitle = rawTitle?.trim() && rawTitle.trim() !== "Untitled Memory" ? rawTitle.trim() : null;
  const heading = storyTitle || (voice ? (conversation ? "Voice conversation" : "Voice note") : displayFileName(active.name) || "Audio");
  const at = recordedAt(active);
  const meta = [
    at ? dayjs(at).format(dayjs(at).year() === dayjs().year() ? "MMM D [at] h:mm A" : "MMM D, YYYY [at] h:mm A") : null,
    sharedLabel && !at ? sharedLabel : null,
  ].filter(Boolean).join(" · ");
  return (
    <Dialog open onOpenChange={(value) => { if (!value) closePage(); }}>
      <DialogContent
        data-sky-card-page={isSkyCardPage(pathname) ? "" : undefined}
        showCloseButton={false}
        className="insights-overlay"
        overlayClassName="insights-overlay-backdrop z-[100]"
      >
        <TooltipProvider>
          <DashboardOverlayFrame
            header={
              <DashboardHeader
                overlay={{
                  title: (
                    <p className={overlayTitleClass}>
                      {voice ? <>Voice <em>{conversation ? "conversation" : "note"}</em></> : <>Audio</>}
                    </p>
                  ),
                  searchLabel: "Search memories",
                  closeLabel: "Close",
                  onSearch: () => {
                    // Search opens beneath this page, so leave it first.
                    closePage();
                    openModal?.("search-memory");
                  },
                  onClose: closePage,
                }}
              />
            }
          >
            <div className="insights-scroll">
              {/* The same content width as the Insights page. */}
              <main className="page-motion mx-auto flex w-[min(100%-32px,700px)] flex-col pb-16 pt-5 sm:w-[min(100%-64px,700px)] sm:pt-9">
                <AudioPreview
                  {...active}
                  onDelete={handleDelete}
                  isActive
                  identicon={identicon}
                  heading={
                    <div className="page-rise page-rise--heading flex flex-col gap-4">
                      <div className="flex flex-col gap-1">
                        <DialogTitle className="font-garamond text-2xl font-normal leading-tight text-text-neutral-strong">
                          {heading}
                        </DialogTitle>
                        <DialogDescription className={meta ? "font-inter text-sm text-text-neutral-weaker" : "sr-only"}>
                          {meta || "Recording"}
                        </DialogDescription>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <ActionBtn {...active} onDelete={handleDelete} readOnly={readOnly} remove={remove} variant="page" />
                        {files.length > 1 ? (
                          <div className="ml-auto flex gap-2">
                            <button type="button" onClick={() => setIndex((value) => clampIndex(value - 1, files.length))} disabled={index === 0} aria-label="Previous file" className="flex size-11 items-center justify-center rounded-full border border-stroke-neutral-weak text-icon-neutral-strong transition-colors hover:bg-fill-neutral-weak disabled:opacity-40">
                              <ChevronLeft className="size-5" aria-hidden />
                            </button>
                            <button type="button" onClick={() => setIndex((value) => clampIndex(value + 1, files.length))} disabled={index === files.length - 1} aria-label="Next file" className="flex size-11 items-center justify-center rounded-full border border-stroke-neutral-weak text-icon-neutral-strong transition-colors hover:bg-fill-neutral-weak disabled:opacity-40">
                              <ChevronRight className="size-5" aria-hidden />
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  }
                />
              </main>
            </div>
          </DashboardOverlayFrame>
        </TooltipProvider>
      </DialogContent>
    </Dialog>
  );
}
