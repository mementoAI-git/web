import "@/components/modal/memory-insights/insights.css";
import { reportFetcherError } from "@/api/report-fetcher-error";
import "../overview-motion.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Maximize2, Mic, PhoneCall, Plus } from "lucide-react";
import { cn } from "@/utility";
import { toast } from "sonner";
import useSWRMutation from "swr/mutation";
import { mutate } from "swr";
import { postFetcher } from "@/api/fetcher";
import endpoint from "@/api/endpoint";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { useTheme } from "@/contexts/theme";
import { useModal } from "@/hooks/use-modal";
import useFileUpload from "@/hooks/use-file-upload";
import { useVoiceCapture } from "@/hooks/use-voice-capture";
import { recoveredTakeMessage } from "@/features/recording/use-recovered-recording";
import { useFeatureFlags } from "@/contexts/feature-flags";
import { QuickCaptureMediaStack } from "@/components/modal/memory/quick-capture/media-stack";
import type { IFile, IOnUploadPayload } from "@/utility/interface";
import { VoiceRecorderIcon as RecordingIcon } from "@/components/recorder/voice-recorder";
import { FloatingVoiceRecorder } from "@/components/recorder/floating-voice-recorder";
import microphoneLight from "@/assets/icon/overview-recording/microphone-light.svg";
import microphoneDark from "@/assets/icon/overview-recording/microphone-dark.svg";
import trash from "@/assets/icon/overview-recording/trash.svg";

const MAX_VOICE_BYTES = 15 * 1024 * 1024;

type SavedVoiceNote = { file: IFile; durationSec?: number };

function readSavedVoiceNotes(key: string | null): IOnUploadPayload[] {
  if (!key) return [];
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "[]") as SavedVoiceNote[];
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((note) => note?.file?._id)
      .map((note) => ({
        id: note.file._id,
        file: null,
        progress: 100,
        duration: note.durationSec,
        uploadedFile: note.file,
      }));
  } catch {
    return [];
  }
}

const HANDED_OFF_EVENT = "memento:overview-draft-handed-off";

/** Lets go of a draft that now lives in a story, even if this card has since unmounted. */
function letGoOfHandedOffDraft(
  userId: string | undefined,
  text: string,
  fileIds: string[],
  outcome: "published" | "draft",
) {
  try {
    if (userId) {
      const textKey = `memento-overview-draft:${userId}`;
      if (localStorage.getItem(textKey) === text) localStorage.removeItem(textKey);
      const voiceKey = `memento-overview-voice:${userId}`;
      const kept = readSavedVoiceNotes(voiceKey)
        .filter((note) => !fileIds.includes(note.id))
        .map((note) => ({ file: note.uploadedFile, durationSec: note.duration }));
      if (kept.length) localStorage.setItem(voiceKey, JSON.stringify(kept));
      else localStorage.removeItem(voiceKey);
    }
  } catch {
    /* The live card below still clears itself. */
  }
  window.dispatchEvent(
    new CustomEvent(HANDED_OFF_EVENT, { detail: { userId, text, fileIds } }),
  );
  if (outcome === "draft") toast.success("Moved to your story drafts.");
}

function storyBodyFromText(text: string) {
  return text
    .split("\n")
    .map(
      (line) =>
        `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")}</p>`,
    )
    .join("");
}

export function OverviewCaptureCard({
  userId,
  onVoiceConversation,
  variant = "default",
}: {
  userId?: string;
  /** Starts a voice conversation from the Talk button; Swift has no Talk here, as it lives in the dock. */
  onVoiceConversation?: () => void;
  /**
   * "swift": Swift Home B's box. No Talk; attach and a hint on the left; record and a black Save on
   * the right, Save dimmed until there's something to save; expand at the top right.
   */
  variant?: "default" | "swift";
}) {
  const swift = variant === "swift";
  const attachRef = useRef<HTMLInputElement>(null);
  const { resolvedTheme } = useTheme();
  const { open } = useModal();
  const { trigger: saveThought, isMutating: saving } = useSWRMutation(
    endpoint.memoriesQuickCapture,
    postFetcher,
  );
  const storageKey = userId ? `memento-overview-draft:${userId}` : null;
  const [text, setText] = useState(() => {
    try {
      return storageKey ? (localStorage.getItem(storageKey) ?? "") : "";
    } catch {
      return "";
    }
  });
  const textRef = useRef(text);
  const savingRef = useRef(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [editorFocused, setEditorFocused] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState<number>();
  const [storageError, setStorageError] = useState(false);
  function updateText(value: string | ((previous: string) => string)) {
    const next = typeof value === "function" ? value(textRef.current) : value;
    textRef.current = next;
    setText(next);
    try {
      if (storageKey) {
        if (next) localStorage.setItem(storageKey, next);
        else localStorage.removeItem(storageKey);
      }
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }

  const { canUse } = useFeatureFlags();
  const { files: allFiles, handleUpload, retryUpload, handleDeleteFile, setFiles } = useFileUpload({ retainFailures: true });
  // Recordings save themselves; they only join the card if their upload or save fails.
  const [autoSaving, setAutoSaving] = useState<string[]>([]);
  const files = allFiles.filter((file) => !autoSaving.includes(file.id));
  const voiceStorageKey = userId ? `memento-overview-voice:${userId}` : null;
  const voiceRestored = useRef(false);
  useEffect(() => {
    const saved = readSavedVoiceNotes(voiceStorageKey);
    if (saved.length) setFiles(saved);
    voiceRestored.current = true;
    // The card remounts per user, so this only needs to run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!voiceStorageKey || !voiceRestored.current) return;
    const uploaded: SavedVoiceNote[] = allFiles.flatMap((file) =>
      file.uploadedFile
        ? [{ file: file.uploadedFile, durationSec: file.duration }]
        : [],
    );
    try {
      if (uploaded.length)
        localStorage.setItem(voiceStorageKey, JSON.stringify(uploaded));
      else localStorage.removeItem(voiceStorageKey);
    } catch {
      setStorageError(true);
    }
  }, [allFiles, voiceStorageKey]);
  useEffect(() => {
    const onHandedOff = (event: Event) => {
      const detail = (event as CustomEvent<{
        userId?: string;
        text: string;
        fileIds: string[];
      }>).detail;
      if (detail.userId !== userId) return;
      if (textRef.current === detail.text) updateText("");
      setFiles((current) =>
        current.filter((file) => !file.uploadedFile || !detail.fileIds.includes(file.uploadedFile._id)),
      );
    };
    window.addEventListener(HANDED_OFF_EVENT, onHandedOff);
    return () => window.removeEventListener(HANDED_OFF_EVENT, onHandedOff);
    // updateText only touches refs and this user's keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setFiles, userId]);
  // Only recordings reach this card elsewhere; Swift can also attach photos and videos.
  const voiceNoteIds = Object.fromEntries(
    files
      .filter((file) => !swift || (file.file?.type || file.uploadedFile?.type || "").startsWith("audio/"))
      .map((file) => [file.id, true as const]),
  );
  const attachmentIds = files.flatMap((file) =>
    file.uploadedFile ? [file.uploadedFile._id] : [],
  );
  const uploadsPending = files.some((file) => file.progress !== 100);
  const recording = useVoiceCapture({
    mode: "audio",
    onAudio: (file, duration) => {
      if (!canUse("attachments.audio_upload")) {
        toast.error("Audio uploads are currently disabled.");
        return;
      }
      if (file.size > MAX_VOICE_BYTES) {
        toast.error("That recording is too large. The limit is 15MB.");
        return;
      }
      void saveRecording(file, duration);
    },
    recoveryKey: userId ? `overview:${userId}` : undefined,
  });
  /** Saves a finished recording as a private story the AI names from its transcript, like mobile. */
  async function saveRecording(file: File, duration: number) {
    const id = crypto.randomUUID();
    const toastId = `overview-recording-save:${id}`;
    setAutoSaving((current) => [...current, id]);
    toast.loading("Saving your recording…", { id: toastId });
    const keepOnCard = () =>
      setAutoSaving((current) => current.filter((item) => item !== id));
    const uploaded = await handleUpload({ id, file, progress: 0, duration });
    if (!uploaded) {
      // The upload reports its own error; the card offers a retry.
      toast.dismiss(toastId);
      keepOnCard();
      return;
    }
    try {
      const result = await saveThought({
        attachments: [uploaded._id],
        visibility: "private",
        auto_title: true,
      });
      if (!result?.success) throw new Error(result?.message);
      setFiles((current) => current.filter((item) => item.id !== id));
      keepOnCard();
      toast.success("Recording saved. We’ll name it once it’s transcribed.", {
        id: toastId,
      });
      void mutate(
        (key) => typeof key === "string" && key.startsWith(endpoint.stories),
      ).catch(() => undefined);
      void mutate(endpoint.userStats).catch(() => undefined);
    } catch {
      keepOnCard();
      toast.error(
        "Couldn’t save your recording. It’s kept on this card, so you can save it from there.",
        { id: toastId },
      );
    }
  }
  const reportedRecordingError = useRef("");
  const recordingToastId = `overview-recording-error:${userId ?? "guest"}`;
  useEffect(() => {
    if (!recording.error) {
      reportedRecordingError.current = "";
      return;
    }
    if (reportedRecordingError.current === recording.error) return;
    reportedRecordingError.current = recording.error;
    toast.error(recording.error, { id: recordingToastId });
  }, [recording.error, recordingToastId]);
  useEffect(() => {
    if (storageError)
      toast.error(
        "Draft couldn’t be saved on this device. Keep this page open.",
        { id: "overview-draft-storage-error" },
      );
  }, [storageError]);
  useEffect(
    () => () => {
      toast.dismiss(recordingToastId);
    },
    [recordingToastId],
  );
  async function saveNow() {
    const submittedAttachments = attachmentIds;
    if (
      savingRef.current ||
      saving ||
      uploadsPending ||
      (!textRef.current.trim() && !submittedAttachments.length)
    )
      return;
    savingRef.current = true;
    const submitted = textRef.current;
    try {
      const result = await saveThought({
        ...(submitted.trim() ? { body: storyBodyFromText(submitted) } : {}),
        ...(submittedAttachments.length
          ? { attachments: submittedAttachments }
          : {}),
        ...(!submitted.trim() ? { auto_title: true } : {}),
        visibility: "private",
      });
      if (!result?.success) {
        toast.error(
          result?.message || "Couldn’t save your thoughts. Try again.",
        );
        return;
      }
      if (textRef.current === submitted) updateText("");
      setFiles((current) =>
        current.filter(
          (file) =>
            !file.uploadedFile ||
            !submittedAttachments.includes(file.uploadedFile._id),
        ),
      );
      toast.success(
        "Quick note saved. Details will finish processing in the background.",
      );
      void mutate(
        (key) => typeof key === "string" && key.startsWith(endpoint.stories),
      ).catch(() => undefined);
      void mutate(endpoint.userStats).catch(() => undefined);
    } catch (error) {
      reportFetcherError(error, "Couldn’t save your thoughts. Try again.");
    } finally {
      savingRef.current = false;
    }
  }
  const isRecording =
    recording.phase === "recording" || recording.phase === "paused";
  const isStarting = recording.phase === "starting";
  const isSavingRecording = recording.phase === "saving";
  const hasText = Boolean(text.trim());
  const hasDraft = hasText || files.length > 0;
  const showRecording = isStarting || isRecording || isSavingRecording;
  // The recorder floats in its own window; the card waits for what it hands back.
  const busy = showRecording;
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const input = textareaRef.current;
    if (!input) return;
    const resize = () => {
      input.style.height = "0px";
      const contentHeight = input.scrollHeight;
      // One line minimum, nine lines before it scrolls; the line height is smaller on phones.
      const line = parseFloat(getComputedStyle(input).lineHeight) || 28;
      input.style.height = `${Math.min(9 * line, Math.max(line, contentHeight))}px`;
      input.style.overflowY = contentHeight > 9 * line ? "auto" : "hidden";
    };
    resize();
    if (typeof ResizeObserver === "undefined") return;
    let width = input.clientWidth;
    const observer = new ResizeObserver(() => {
      if (input.clientWidth !== width) {
        width = input.clientWidth;
        resize();
      }
    });
    observer.observe(input);
    return () => observer.disconnect();
  }, [text, showRecording]);
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const height = card.getBoundingClientRect().height;
      if (height) setCardHeight(height);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    return () => observer.disconnect();
  }, [text, showRecording, files.length, recording.phase]);
  const canEdit = !showRecording && !busy && !saving;
  const cardState = hasDraft ? "draft" : "default";
  const dark = resolvedTheme === "dark";
  const roundButton =
    "size-10 shrink-0 rounded-full border-stroke-neutral-strong bg-transparent p-[9px] md:border-stroke-neutral-weak text-icon-neutral-weak max-[374px]:size-9 max-[374px]:p-2";
  // Under 375px wide the buttons and the microphone stop fitting on one row,
  // so everything gets a little tighter instead of the microphone dropping a line.
  const compactPill = "max-[374px]:gap-1.5 max-[374px]:px-3";
  // Opens the full story editor, carrying any draft text and recordings with it.
  const continueAsStory = () =>
    open?.("create-memory", {
      payload: hasText ? { body: storyBodyFromText(text) } : {},
      onHandedOff: (outcome: "published" | "draft") =>
        letGoOfHandedOffDraft(userId, text, attachmentIds, outcome),
      ...(files.length
        ? {
            attachments: files.flatMap((file) =>
              file.uploadedFile ? [{ file: file.uploadedFile, duration: file.duration }] : [],
            ),
          }
        : {}),
    });

  const recordButton = (
    <Button
      disabled={busy || saving}
      variant="outline"
      size="icon"
      aria-label={hasDraft ? "Record more" : "Record your thoughts"}
      onClick={() => void recording.start()}
      className={roundButton}
    >
      <RecordingIcon src={dark ? microphoneDark : microphoneLight} />
    </Button>
  );

  const expandButton = (
    <Button
      disabled={busy || saving || uploadsPending}
      variant="outline"
      size="icon"
      aria-label={hasDraft ? "Continue as a full story" : "Write a full story"}
      onClick={() => (hasDraft ? continueAsStory() : open?.("create-memory"))}
      className={roundButton}
    >
      <Maximize2 className="size-[18px] text-icon-neutral-strong" strokeWidth={1.75} aria-hidden />
    </Button>
  );

  const attachFiles = (list: FileList | null) => {
    Array.from(list ?? []).forEach((file) => {
      void handleUpload({ id: crypto.randomUUID(), file, progress: 0 });
    });
    if (attachRef.current) attachRef.current.value = "";
  };

  const swiftControls = (
    <div data-capture-actions className="relative flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <input
          ref={attachRef}
          type="file"
          accept="image/*,video/*"
          multiple
          hidden
          aria-hidden
          tabIndex={-1}
          onChange={(event) => attachFiles(event.target.files)}
        />
        <button
          type="button"
          aria-label="Attach photos or videos"
          disabled={busy || saving}
          onClick={() => attachRef.current?.click()}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--swift-soft)] text-[var(--swift-text)] transition-[background-color,transform] hover:bg-[var(--swift-soft-hover)] active:scale-[0.95] disabled:cursor-default disabled:opacity-40"
        >
          <Plus className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
        <span className="min-w-0 truncate font-rounded text-[14px] text-[var(--swift-text-muted)] max-[420px]:hidden">
          Saved to My stories as a quick note
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-2.5">
        {files.length > 0 ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Clear this draft"
            disabled={busy || saving}
            onClick={() => setClearOpen(true)}
            className="size-10 rounded-full bg-fill-error-weak text-icon-error-strong hover:bg-fill-error-weak/80"
          >
            <img src={trash} alt="" aria-hidden width={20} height={20} className="size-5 shrink-0" />
          </Button>
        ) : null}
        <button
          type="button"
          disabled={busy || saving}
          aria-label={hasDraft ? "Record more" : "Record your thoughts"}
          onClick={() => void recording.start()}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-fill-error-weak text-icon-error-strong transition-transform active:scale-[0.95] disabled:cursor-default disabled:opacity-40"
        >
          <Mic className="size-[18px]" strokeWidth={1.9} aria-hidden />
        </button>
        <button
          type="button"
          aria-label="Save as a quick note"
          disabled={!hasDraft || busy || saving || uploadsPending}
          onClick={() => void saveNow()}
          className="h-10 shrink-0 cursor-pointer rounded-full bg-[var(--swift-text)] px-5 font-rounded text-[15px] font-semibold text-[var(--swift-on-text)] transition-[opacity,transform] active:scale-[0.97] disabled:cursor-default disabled:opacity-35"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );

  return (
    <div
      className="overview-capture-resize t-resize"
      style={{ height: cardHeight }}
    >
      <div
        ref={cardRef}
        onClick={(event) => {
          if (
            !canEdit ||
            (event.target as HTMLElement).closest(
              "textarea, [data-capture-actions], [role=alertdialog]",
            )
          )
            return;
          textareaRef.current?.focus();
        }}
        data-state={cardState}
        className={`overview-capture-card overview-motion sky-card relative isolate flex min-h-[178px] flex-col justify-between overflow-hidden rounded-3xl border border-transparent bg-[var(--insights-card)] ${hasDraft ? "p-[23px]" : "p-6 max-[374px]:p-4"} gap-0`}
        data-testid="overview-capture-card"
      >
        <div
          data-testid="capture-writing-area"
          className={`relative flex-1 ${canEdit ? "cursor-text" : ""} ${swift ? "pb-6 pr-12" : hasDraft ? "pb-[45px]" : "pb-8"}`}
        >
          <textarea
                ref={textareaRef}
                aria-label="Your thoughts"
                placeholder={editorFocused ? "" : "What’s on your mind today?"}
                onFocus={() => setEditorFocused(true)}
                onBlur={() => setEditorFocused(false)}
                value={text}
                onChange={(event) => updateText(event.target.value)}
                rows={1}
                readOnly={showRecording || busy || saving}
                className="overview-capture-input relative min-h-[26px] w-full resize-none bg-transparent font-garamond text-[18px] leading-[26px] sm:min-h-[28px] sm:text-[20px] sm:leading-[28px] text-text-neutral-strong outline-none placeholder:text-text-neutral-weak"
              />
        </div>
        {files.length > 0 && (
          <div data-capture-actions className="pb-4">
            <QuickCaptureMediaStack
              files={files}
              voiceNoteIds={voiceNoteIds}
              onRetry={retryUpload}
              onRemove={(id) => {
                const file = files.find((item) => item.id === id);
                if (file?.uploadedFile) void handleDeleteFile(file).catch(() => undefined);
                else setFiles((current) => current.filter((item) => item.id !== id));
              }}
            />
          </div>
        )}
        {recording.recovered && !showRecording ? (
          <div
            role="status"
            data-capture-actions
            className="mb-4 flex flex-col gap-3 rounded-2xl border border-stroke-neutral-weak bg-fill-neutral-weak p-4 sm:flex-row sm:items-center"
          >
            <p className="min-w-0 flex-1 font-inter text-sm text-text-neutral-strong">
              <span className="block font-semibold">Not saved yet</span>
              {recoveredTakeMessage(recording.recovered)}
            </p>
            <div className="flex shrink-0 gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={recording.discardRecovered}>
                Discard
              </Button>
              <Button type="button" size="sm" onClick={recording.saveRecovered}>
                Save
              </Button>
            </div>
          </div>
        ) : null}
        {swift ? (
          <div data-capture-actions className="absolute right-4 top-4 z-10">
            <button
              type="button"
              disabled={busy || saving || uploadsPending}
              aria-label={hasDraft ? "Continue as a full story" : "Write a full story"}
              onClick={() => (hasDraft ? continueAsStory() : open?.("create-memory"))}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full text-[var(--swift-text)] transition-colors hover:bg-[var(--swift-soft)] disabled:cursor-default disabled:opacity-40"
            >
              <Maximize2 className="size-[18px]" strokeWidth={1.75} aria-hidden />
            </button>
          </div>
        ) : null}
        {showRecording ? (
          <FloatingVoiceRecorder
            phase={recording.phase}
            seconds={recording.seconds}
            levels={recording.levels}
            silent={recording.silent}
            onCancel={recording.cancel}
            onDone={recording.stop}
            onTogglePause={recording.togglePause}
          />
        ) : null}
        {swift ? swiftControls : <div
            key={hasDraft ? "draft-controls" : "default-controls"}
            data-capture-actions
            data-open="true"
            className="t-panel-slide relative flex items-start justify-between gap-4 max-[374px]:gap-2"
          >
            {/* As in the app. Empty: Talk leads in the call green, with record and expand
                as round buttons on the right. With a draft, Save is the one main action on
                the right and the tools move left. */}
            {hasDraft ? (
              <>
                <div className="flex min-w-0 items-center gap-2.5">
                  {recordButton}
                  {expandButton}
                  {files.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Clear this draft"
                      disabled={busy || saving}
                      onClick={() => setClearOpen(true)}
                      className={cn(roundButton, "border-stroke-error-weak bg-fill-error-weak text-icon-error-strong hover:bg-fill-error-weak/80")}
                    >
                      <img src={trash} alt="" aria-hidden width={20} height={20} className="size-5 shrink-0" />
                    </Button>
                  ) : null}
                </div>
                <Button
                  key="save-transcript"
                  type="button"
                  size="lg"
                  aria-label="Save as a quick note"
                  disabled={busy || saving || uploadsPending}
                  onClick={() => void saveNow()}
                  className="ml-auto rounded-[14px]"
                >
                  {saving ? "Saving…" : "Save"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  key="voice-conversation"
                  disabled={busy}
                  onClick={onVoiceConversation}
                  aria-label="Talk to Memento"
                  className={`h-10 gap-2 rounded-[14px] border-0 bg-fill-overview-voice px-4 font-geist text-sm font-semibold text-white [background-image:none] hover:bg-fill-overview-voice/90 ${compactPill}`}
                >
                  <PhoneCall className="size-[17px] shrink-0" strokeWidth={2} aria-hidden /> Talk
                </Button>
                <div className="ml-auto flex shrink-0 items-center gap-2.5">
                  {recordButton}
                  {expandButton}
                </div>
              </>
            )}
          </div>}
        <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{files.length ? "Clear this draft?" : "Clear your text?"}</AlertDialogTitle>
              <AlertDialogDescription>
                {files.length
                  ? "This deletes your recording and removes the draft from this card and this device."
                  : "This removes the draft from this card and this device."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep text</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  updateText("");
                  files.forEach((file) => {
                    if (file.uploadedFile)
                      void handleDeleteFile(file).catch(() => undefined);
                  });
                  setFiles([]);
                }}
              >
                Clear text
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
