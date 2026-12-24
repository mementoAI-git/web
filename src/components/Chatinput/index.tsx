import { DictationRecorder } from "@/components/recorder/voice-recorder";
import { ChatDesignIcon } from "@/components/chat-design-icon";
import { useVoiceSession } from "@/contexts/voice-session";
import { useStore } from "@/hooks/use-store";
import { ensureAiConsent, hasAiConsentNow } from "@/features/chat/ai-consent";
import { buildPromptWithReplyQuote } from "@/utility/chat-reply-prompt";
import { TimesIcon } from "@/components/icons";
import { cn, concatStrings } from "@/utility";
import endpoint from "@/api/endpoint";
import { deleteFetcher } from "@/api/fetcher";
import { useModal } from "@/hooks/use-modal";
import { toast } from "sonner";
import {
  type ChatReplyQuote,
  snippetReplyText,
} from "@/utility/chat-reply-prompt";
import React, {
  type ClipboardEvent,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { InlineVoiceSession } from "./inline-voice-session";
import Spinner from "../spinner";
import useFileUpload from "@/hooks/use-file-upload";
import { type IFile, type IOnUploadPayload } from "@/utility/interface";
import { v4 as uuidv4 } from "uuid";
import { FileThumbnails } from "@/components/modal/memory/create/file-thumbnails";
import { isEmpty } from "lodash";
import { SUPPORTED_FILE_TYPES, inferMimeType, isSupportedFileMime } from "@/utility/constant";
import { ArrowUp, Square } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

export interface IOnSendPayload {
  attachments?: IFile[];
  text: string;
  /** Quoted message context (embedded in the prompt on send). */
  replyTo?: ChatReplyQuote | null;
}

export type { ChatReplyQuote };

export interface IChatinputProps {
  connectionPersonId?: string;
  voiceEnabled?: boolean;
  placeholder?: string;
  className?: string
  inputClassName?: string
  topic?: boolean
  typing?: boolean
  loading?: boolean
  onChangeText?: (str: string) => void;
  onSend?: (p: IOnSendPayload) => void
  onVoiceSessionChange?: (active: boolean) => void;
  onStop?: () => void
  memoryId?: string | null
  history?: { role: "user" | "ai", text: string }[]
  /** When set, draft text is restored from and saved to localStorage (text only). */
  draftStorageKey?: string | null
  /** Message being replied to; shown above the field until send or clear. */
  replyQuote?: ChatReplyQuote | null;
  onClearReplyQuote?: () => void;
  /** Starts as one row (attach, text, actions) and grows into the full box once the text wraps. */
  singleLine?: boolean;
}

type ChatinputImplProps = IChatinputProps & {
  wrapperClassName: string
  shellTestId?: string
}

function ChatinputImpl({
  wrapperClassName,
  connectionPersonId,
  voiceEnabled = true,
  placeholder = "Type text here...",
  shellTestId,
  className = "",
  inputClassName = "",
  topic = false,
  typing = false,
  loading = false,
  onStop,
  onVoiceSessionChange,
  onSend,
  memoryId,
  history = [],
  draftStorageKey = null,
  replyQuote = null,
  onClearReplyQuote,
  singleLine = false,
}: ChatinputImplProps) {
  const location = useLocation();
  const voice = useVoiceSession();
  const { user } = useStore();
  const [voiceSending, setVoiceSending] = useState(false);
  const navigate = useNavigate();
  const voiceRouteMatch = location.pathname.match(/^\/chat\/([^/]+)\/voice\/?$/);
  const voiceRouteChatId = voiceRouteMatch?.[1] ?? null;
  const isVoiceCallRoute = Boolean(voiceRouteChatId);
  const pathChatId = location.pathname.match(/^\/chat\/([^/]+)\/?$/)?.[1];
  const voiceNavTargetId = memoryId ?? pathChatId ?? null;
  const voiceCallTo =
    voiceNavTargetId ? `/chat/${voiceNavTargetId}?voice=1` : null;

  const readDraft = useCallback(() => {
    if (!draftStorageKey || typeof localStorage === "undefined") return "";
    try {
      return localStorage.getItem(draftStorageKey) ?? "";
    } catch {
      return "";
    }
  }, [draftStorageKey]);

  const [text, setText] = useState("")
  /** Voice UI when URL is …/chat/:id/voice or user chose voice without a chat URL (e.g. landing). */
  const [inlineVoiceOpen, setInlineVoiceOpen] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputWrapperRef = useRef<HTMLDivElement>(null)
  /** Prevents double-applying `?starter=` when layout re-runs before navigation replaces the URL. */
  const starterAppliedPathKeyRef = useRef<string | null>(null)

  const [isQuickRecording, setIsQuickRecording] = useState(false)

  const { push } = useModal();
  // Failed uploads stay in the tray with Retry, instead of vanishing.
  const { files, handleUpload, setFiles, cancelUpload, retryUpload } = useFileUpload({ retainFailures: true });

  const isVoiceMode = isVoiceCallRoute || new URLSearchParams(location.search).get("voice") === "1" || inlineVoiceOpen;

  useEffect(() => {
    if (!voice || !isVoiceMode || !voiceEnabled) return;
    voice.start({ connectionPersonId, memoryId: voiceNavTargetId === "new" ? null : voiceNavTargetId, history });
    const params = new URLSearchParams(location.search);
    params.delete("voice");
    navigate(`${isVoiceCallRoute ? `/chat/${voiceRouteChatId}` : location.pathname}${params.size ? `?${params}` : ""}`, { replace: true });
    setInlineVoiceOpen(false);
  }, [voice, voiceEnabled, connectionPersonId, isVoiceMode, voiceNavTargetId, history, location.pathname, location.search, navigate, isVoiceCallRoute, voiceRouteChatId]);

  useLayoutEffect(() => {
    if (!draftStorageKey) {
      setText("");
      starterAppliedPathKeyRef.current = null;
      return;
    }

    const pathKey = `${location.pathname}:${draftStorageKey}`;
    const params = new URLSearchParams(location.search);
    const starter = params.get("starter");

    if (starter && starterAppliedPathKeyRef.current !== pathKey) {
      let decoded = starter;
      try {
        decoded = decodeURIComponent(starter);
      } catch {
        /* keep raw */
      }
      const trimmed = decoded.trim().slice(0, 4000);
      if (trimmed) {
        starterAppliedPathKeyRef.current = pathKey;
        try {
          localStorage.setItem(draftStorageKey, trimmed);
        } catch {
          /* ignore */
        }
        setText(trimmed);
        params.delete("starter");
        const nextSearch = params.toString();
        navigate(
          { pathname: location.pathname, search: nextSearch ? `?${nextSearch}` : "" },
          { replace: true },
        );
        return;
      }
    }

    if (!starter) {
      starterAppliedPathKeyRef.current = null;
    }
    setText(readDraft());
  }, [draftStorageKey, readDraft, location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!draftStorageKey) return;
    const t = window.setTimeout(() => {
      try {
        if (text.trim()) {
          localStorage.setItem(draftStorageKey, text);
        } else {
          localStorage.removeItem(draftStorageKey);
        }
      } catch {
        /* ignore quota / private mode */
      }
    }, 400);
    return () => window.clearTimeout(t);
  }, [text, draftStorageKey]);

  const MAX_TEXTAREA_HEIGHT = 300;

  const adjustHeight = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const contentHeight = textarea.scrollHeight;
    const nextHeight = Math.min(contentHeight, MAX_TEXTAREA_HEIGHT);
    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY =
      contentHeight > MAX_TEXTAREA_HEIGHT ? "auto" : "hidden";
  }, []);

  const processFileForUpload = useCallback(
    async (file: File) => {
      const resolvedType = file.type || inferMimeType(file.name);
      if (!isSupportedFileMime(resolvedType, SUPPORTED_FILE_TYPES)) {
        toast.error(
          "Please select a supported file type (images, PDF, video, or audio)",
        );
        return;
      }

      // Match API multer limit (api/src/middleware/file-upload.ts)
      const maxSize = 15 * 1024 * 1024;
      if (file.size > maxSize) {
        toast.error("File size must be less than 15MB");
        return;
      }

      // A local address shows the tile at once, without reading the whole file first.
      const uploadPayload: IOnUploadPayload = {
        id: uuidv4(),
        file,
        progress: 0,
        base64: URL.createObjectURL(file),
      };

      await handleUpload(uploadPayload);
    },
    [handleUpload],
  );

  const handleFileUpload = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const selected = Array.from(e.target.files || []);
      e.target.value = "";
      // Every file starts uploading straight away, side by side.
      await Promise.all(selected.map(processFileForUpload));
    },
    [processFileForUpload],
  );

  /** Pasted or dropped files: every supported one is attached, not only the first image. */
  const attachFiles = useCallback(
    (list: Pick<FileList, "length" | "item"> | File[] | null | undefined) => {
      const picked: File[] = [];
      for (let i = 0; i < (list?.length ?? 0); i += 1) {
        const file = Array.isArray(list) ? list[i] : list?.item(i);
        if (file) picked.push(file);
      }
      if (!picked.length) return false;
      void Promise.all(picked.map(processFileForUpload));
      return true;
    },
    [processFileForUpload],
  );

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLTextAreaElement>) => {
      // Text pastes as usual; only files are taken over. Some browsers put a
      // screenshot only in the clipboard's items, so those are read too.
      const dt = e.clipboardData;
      if (!dt) return;
      const pasted = dt.files?.length
        ? dt.files
        : Array.from(dt.items ?? []).flatMap((item) => item?.kind === "file" ? [item.getAsFile()].filter((f): f is File => Boolean(f)) : []);
      if (attachFiles(pasted)) e.preventDefault();
    },
    [attachFiles],
  );

  const handleSend = async () => {
    if (voiceSending || loading || typing) return;
    if (files.some((file) => !file.uploadedFile?._id)) {
      return;
    }
    if (!text.trim() && files.length === 0) {
      return;
    }

    const attachments = files
      .filter(f => f.uploadedFile)
      .map(f => f.uploadedFile);

    const payload: IOnSendPayload = {
      text,
      attachments,
      replyTo: replyQuote ?? null,
    };
    if (voice?.active && voice.connectionPersonId === connectionPersonId) {
      setVoiceSending(true);
      try {
        await voice.send({ text: buildPromptWithReplyQuote(text, replyQuote ?? null), attachments });
        onClearReplyQuote?.();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not send to voice. Please try again.");
        return;
      } finally {
        setVoiceSending(false);
      }
    } else {
      // First message: ask for AI consent first. Not now keeps the draft unsent.
      if (!hasAiConsentNow(user?._id) && !(await ensureAiConsent(user?._id))) return;
      onSend?.(payload);
    }
    if (draftStorageKey) {
      try {
        localStorage.removeItem(draftStorageKey);
      } catch {
        /* ignore */
      }
    }
    setText("");
    for (const sent of files) {
      if (sent.base64?.startsWith("blob:")) URL.revokeObjectURL(sent.base64);
    }
    setFiles([]);
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      e.stopPropagation();
      const uploadsPending = files.some((file) => !file.uploadedFile?._id);
      if (
        !loading &&
        !typing &&
        !uploadsPending &&
        (text.trim() || files.length > 0)
      ) {
        handleSend();
      }
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (text.trim() || files.length > 0) {
        handleSend();
      }
    }
  };

  // Removing takes the tile away at once. A finished upload is deleted in the background;
  // one still uploading is deleted as soon as it lands.
  const handleRemoveFile = useCallback((fileId: string) => {
    const file = files.find(f => f.id === fileId);
    if (!file) return;
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
    if (file.base64?.startsWith("blob:")) URL.revokeObjectURL(file.base64);
    if (file.uploadedFile?.name) {
      void deleteFetcher(concatStrings(endpoint.files, file.uploadedFile.name, "/")).catch(() => {});
    } else if (!file.uploadFailed) {
      cancelUpload(fileId);
    }
  }, [files, setFiles, cancelUpload]);

  // Tapping a tile opens it, uploaded or not, with the others to swipe through.
  const handleOpenFile = useCallback((fileId: string) => {
    const previewable = files.filter((f) => f.uploadedFile?._id || f.file);
    const startIndex = previewable.findIndex((f) => f.id === fileId);
    if (startIndex < 0) return;
    push?.("file-preview", {
      readOnly: true,
      startIndex,
      files: previewable.map((f) => f.uploadedFile?._id ? f.uploadedFile : {
        _id: f.id,
        url: f.base64 || "",
        name: f.file?.name || "",
        size: f.file?.size || 0,
        type: f.file?.type || "",
      }),
    });
  }, [files, push]);

  // One row until the text needs a second line; back to one row once it is cleared.
  const [expanded, setExpanded] = useState(false);
  const rowMode =
    singleLine && !expanded && files.length === 0 && !replyQuote?.text?.trim() && !isQuickRecording;
  // Recording takes over the composer; anything already written or attached stays above it.
  const recordingOnly =
    isQuickRecording && !text.trim() && files.length === 0 && !replyQuote?.text?.trim();

  useLayoutEffect(() => {
    adjustHeight();
    if (!singleLine) return;
    if (!text) {
      setExpanded(false);
      return;
    }
    const textarea = textareaRef.current;
    if (!rowMode || !textarea) return;
    const lineHeight = Number.parseFloat(getComputedStyle(textarea).lineHeight) || 24;
    if (text.includes("\n") || textarea.scrollHeight > lineHeight * 1.5) setExpanded(true);
  }, [text, adjustHeight, singleLine, rowMode]);

  const uploadsPending =
    files.some((file) => !file.uploadedFile?._id);
  const hasSendableContent = Boolean(text.trim()) || files.length > 0;
  const sendDisabled =
    typing ||
    loading ||
    uploadsPending ||
    voiceSending ||
    Boolean(voice?.active && voice.connectionPersonId === connectionPersonId && !voice.ready) ||
    !hasSendableContent;
  const showSendControl = !typing && (hasSendableContent || loading);

  /** URL /chat/:id/voice supplies id before memory SWR resolves — Live API needs this for context + saving. */
  const voiceMemoryId = memoryId ?? (voiceRouteChatId === "new" ? null : voiceRouteChatId);

  if (isVoiceMode && !voice && voiceEnabled) {
    return (
      <InlineVoiceSession
        connectionPersonId={connectionPersonId}
        onSessionChange={onVoiceSessionChange}
        onEnd={() => {
          const params = new URLSearchParams(location.search);
          params.delete("voice");
          const path = isVoiceCallRoute ? `/chat/${voiceRouteChatId}` : location.pathname;
          navigate(`${path}${params.size ? `?${params}` : ""}`, { replace: true });
          setInlineVoiceOpen(false);
        }}
        memoryId={voiceMemoryId}
        history={history}
      />
    );
  }

  return (
    <div className={cn(wrapperClassName)} data-testid={shellTestId}>
      <div className="w-full min-w-0">
        <div
          ref={inputWrapperRef}
          data-testid="chat-composer-surface"
          // Files dropped on the composer attach like picked ones.
          onDragOver={(event) => {
            if (event.dataTransfer?.types?.includes("Files")) event.preventDefault();
          }}
          onDrop={(event) => {
            if (attachFiles(event.dataTransfer?.files)) event.preventDefault();
          }}
          onClick={(event) => {
            // Keep toolbar actions and native textarea caret placement intact.
            if ((event.target as Element).closest('button, a, input, textarea, select, label, [role="button"], [role="menuitem"], [contenteditable="true"]')) return;
            textareaRef.current?.focus();
          }}
          className={
            cn(
              "sky-card chat-composer-surface flex w-full min-w-0 cursor-text border border-stroke-neutral-weak bg-fill-neutral-weak transition-[border-color,box-shadow,border-radius] duration-150 focus-within:shadow-sm",
              rowMode
                ? "min-h-0 flex-row items-center gap-2 rounded-full p-2 sm:p-2"
                : recordingOnly
                  ? "min-h-0 flex-col rounded-[28px] p-2 sm:p-2"
                  : isQuickRecording
                    ? "min-h-0 flex-col gap-4 rounded-3xl p-4 sm:p-5"
                    : "min-h-[140px] flex-col gap-4 rounded-3xl p-4 sm:p-5",
              className
            )
          }
        >
          {files.length > 0 && (
            <FileThumbnails files={files} onRemove={handleRemoveFile} onRetry={retryUpload} onOpen={handleOpenFile} />
          )}
          {replyQuote?.text?.trim() ? (
            <div className="flex w-full min-w-0 items-start gap-2 rounded-l-[2px] rounded-r-xl border-l-[3px] border-stroke-brand-strong bg-fill-neutral-weaker px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="font-inter text-[11px] font-semibold uppercase tracking-wide text-text-neutral-weak">
                  Replying to{" "}
                  {replyQuote.from ?? (replyQuote.role === "user" ? "your message" : "Memento")}
                </p>
                <p className="mt-0.5 line-clamp-3 font-inter text-sm text-text-neutral-strong">
                  {snippetReplyText(replyQuote.text)}
                </p>
              </div>
              {onClearReplyQuote ? (
                <button
                  type="button"
                  onClick={onClearReplyQuote}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-text-neutral-weak transition-colors hover:bg-fill-neutral-weaker hover:text-text-neutral-strong"
                  aria-label="Cancel reply"
                >
                  <TimesIcon className="size-4" aria-hidden />
                </button>
              ) : null}
            </div>
          ) : null}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={placeholder}
            aria-label={connectionPersonId ? placeholder : undefined}
            className={cn(
              "w-full resize-none overflow-hidden bg-transparent font-geist text-sm leading-5 text-text-neutral-strong outline-none placeholder:text-text-neutral-weaker sm:text-base sm:leading-6",
              rowMode
                ? "order-2 min-h-0 min-w-0 flex-1 px-1"
                : isQuickRecording
                  ? "min-h-0 shrink-0"
                  : "min-h-12 shrink-0",
              isQuickRecording && !text.trim() && "hidden",
              {
                [inputClassName]: !isEmpty(inputClassName),
              },
            )}
            rows={1}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
          />
          {isQuickRecording ? (
            // Chat can't read a recording right now, so speech goes in as text to send.
            <DictationRecorder
              onTranscript={(spoken) => {
                setText((current) =>
                  current.trim()
                    ? `${current}${/\s$/.test(current) ? "" : " "}${spoken}`
                    : spoken,
                );
                requestAnimationFrame(() => textareaRef.current?.focus());
              }}
              onClose={() => setIsQuickRecording(false)}
            />
          ) : null}
          <div className={rowMode ? "contents" : isQuickRecording ? "hidden" : "mt-auto flex justify-between gap-3"}>
            <div className={cn("flex items-center gap-2", rowMode && "order-1")}>
              {/* File Upload Button */}
              <label
                htmlFor="chat-file-trigger"
                aria-label="Attach file"
                className="flex size-9 md:size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-stroke-neutral-weak bg-fill-neutral-weak text-icon-neutral-strong transition-[transform,background-color,color] duration-150 hover:bg-fill-neutral-weak hover:text-text-neutral-strong active:scale-[0.97]"
              >
                <ChatDesignIcon name={topic ? "plus" : "attachment"} />
                <input
                  id="chat-file-trigger"
                  type="file"
                  multiple
                  accept={SUPPORTED_FILE_TYPES.join(",")}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>


            </div>

            <div className={cn("flex shrink-0 items-center", topic ? "gap-1" : "gap-2", rowMode && "order-3")}>
              {!typing && (!showSendControl || topic) ? (
                <button
                  type="button"
                  disabled={isQuickRecording}
                  onClick={() => setIsQuickRecording(true)}
                  className={cn(
                    "flex size-9 md:size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-transparent text-icon-neutral-strong transition-[transform,background-color,color] duration-150 hover:bg-fill-neutral-weak hover:text-text-neutral-strong active:scale-[0.97]",
                  )}
                  aria-label="Dictate a message"
                >
                  <ChatDesignIcon name="microphone" />
                </button>
              ) : null}
              {voiceEnabled && !topic && !typing && !showSendControl && !isQuickRecording ? (
                <button
                  type="button"
                  aria-label="Voice call"
                  aria-pressed={Boolean(voice?.active)}
                  disabled={Boolean(voice?.active)}
                  onClick={() => {
                    if (voice) voice.start({ connectionPersonId, memoryId: voiceNavTargetId === "new" ? null : voiceNavTargetId ?? memoryId, history });
                    else if (voiceCallTo) navigate(voiceCallTo);
                    else setInlineVoiceOpen(true);
                  }}
                  className="flex size-9 md:size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-fill-overview-voice text-white transition-[transform,opacity] hover:opacity-90 active:scale-[0.97] disabled:cursor-default disabled:opacity-50"
                >
                  <ChatDesignIcon name="phone" />
                </button>
              ) : null}
              {typing ? (
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop"
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-fill-chat-send text-icon-chat-send md:size-10"
                >
                  <Square className="size-4" fill="currentColor" aria-hidden />
                </button>
              ) : null}
              {showSendControl || topic ? (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={sendDisabled || (topic && !showSendControl)}
                  aria-label="Send"
                  className="flex size-9 md:size-10 shrink-0 items-center justify-center rounded-full bg-fill-chat-send text-icon-chat-send transition-[transform,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <span className="sr-only">Sending...</span>
                      <Spinner loading className="!size-4" />
                    </>
                  ) : (
                    <>{topic ? <ChatDesignIcon name="send" /> : <ArrowUp className="size-4" strokeWidth={2} aria-hidden />}<span className="sr-only">Send</span></>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Chatinput(props: IChatinputProps) {
  return (
    <ChatinputImpl
      shellTestId="chat-input-landing-shell"
      wrapperClassName="mx-auto w-full min-w-0 max-w-[600px]"
      {...props}
    />
  );
}

export function ConversationChatinput(props: IChatinputProps) {
  return (
    <ChatinputImpl
      shellTestId="chat-input-conversation-shell"
      wrapperClassName="w-full min-w-0"
      singleLine
      {...props}
    />
  );
}
