import { cn, getDuration, isEmpty } from "@/utility";
import { WaveIcon } from "@/components/icons";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import dayjs from "dayjs";
import { ChatDesignIcon } from "@/components/chat-design-icon";
import { ChatTypingIndicator } from "@/components/chat-typing-indicator";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { snippetReplyText, type ChatReplyQuote } from "@/utility/chat-reply-prompt";
import type { IFile, ILinkMetadata } from "@/utility/interface";
import { ChatMediaGroup } from "./chat-media-group";
import { ChatLinkCard } from "./chat-link-preview";
import { pullSharedLinks } from "./chat-link-utils";
import { buildConversationAssetIndex, splitStackedMedia } from "./conversation-assets";
import { ChatConfirmCard, ChatReplySources, ChatShareCard, MementoLinkChip } from "./chat-memory-links";
import { ReactionBadges, ReactionPicker } from "./message-reactions";
import { hasReactions, type MessageReactions } from "@/features/chat/message-reactions";
import { parseMementoLink, splitConfirmations } from "./memento-links";
import { ChatDoneCard } from "./chat-action-cards";
import { joinReplyBubbles, replyBubbleBreaks, splitReplyBubbles } from "./reply-bubbles";

type ChatAttachment = Pick<IFile, "url" | "name"> &
  Partial<Omit<IFile, "url" | "name">>;

interface IBubbleProps {
  /** Something shared as its own card, above the text like links and media. */
  card?: ReactNode;
  /** Source cards for a reply whose sources aren't links in its text. */
  sources?: ReactNode;
  /** Off for words written by someone else, so they can't show buttons that act on this account. */
  allowActions?: boolean;
  /** Said beside Retry after a failed send. */
  failedLabel?: string;
  /** Extra controls for the row under the bubble, after Copy and Reply. */
  metaActions?: ReactNode;
  role?: "user" | "ai" | string
  attatchments?: ChatAttachment[]
  text?: string
  duration?: number
  is_voice?: boolean
  /** Compact variant for sidebar: 14px body text, user messages use bg-v3-fill-weak */
  compact?: boolean
  topic?: boolean
  /** ISO timestamp from the server; shown when valid */
  createdAt?: string
  /** When true, show retry after a failed send (user messages only) */
  sendFailed?: boolean
  onRetry?: () => void
  /** When false, hide time + copy (defaults to hidden when `compact`) */
  showMessageMeta?: boolean
  /** Shown above the body on user bubbles when this message was a reply */
  replyQuote?: ChatReplyQuote | null
  onReply?: () => void
  /** Host Chat: deep-dive accent on assistant bubbles */
  hostChatDeepDive?: boolean
  modelLabel?: string
  linkMetadata?: ILinkMetadata[]
  /** Saved reactions: the member's own and your Memento's. */
  reactions?: MessageReactions
  /** Who left the other reactions, in a chat with a connection. */
  reactionNames?: { person: string; memento: string }
  /** Set or clear the member's reaction; hidden until the message is saved. */
  onReact?: (emoji: string) => void
  /** The member's own saved message: delete one of its files from the viewer. */
  onDeleteFile?: (fileId: string) => Promise<void>
}

interface ITypingBubbleProps extends Pick<IBubbleProps, "text" | "modelLabel" | "topic"> {
  streamDone: boolean
  onFinish: (text: string) => void
}

/** One bubble's text: Memento's links become chips, its headings plain bold lines. */
function ReplyMarkdown({ body, compact, showSourceCards }: { body: string; compact: boolean; showSourceCards: boolean }) {
  return (
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children, ...props }) => (
            <p
              className={
                compact
                  ? "text-[14px] leading-relaxed"
                  : "text-base leading-6 sm:leading-7"
              }
              {...props}
            >
              {children}
            </p>
          ),
          ul: ({ children }) => <ul className="list-disc space-y-0.5 pl-5 marker:text-text-neutral-weak">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal space-y-0.5 pl-5 marker:text-text-neutral-weak">{children}</ol>,
          li: ({ children }) => <li className="pl-0.5 [&>p]:inline">{children}</li>,
          h1: ({ children }) => <p className="font-semibold">{children}</p>,
          h2: ({ children }) => <p className="font-semibold">{children}</p>,
          h3: ({ children }) => <p className="font-semibold">{children}</p>,
          blockquote: ({ children }) => <blockquote className="border-l-[3px] border-stroke-neutral-weak pl-3 text-text-neutral-weak">{children}</blockquote>,
          a: ({ href, children, ...props }) => {
            const memento = parseMementoLink(href);
            if (memento?.kind === "share") return <ChatShareCard link={memento} compact={compact} />;
            // Replies show linked memories as cards underneath, so the title stays plain text.
            if (memento && showSourceCards) return <>{children}</>;
            if (memento) return <MementoLinkChip link={memento}>{children}</MementoLinkChip>;
            return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "max-w-full break-all text-text-brand-strong underline underline-offset-2 hover:opacity-80",
              )}
              {...props}
            >
              {children}
            </a>
            );
          },
        }}
      >
        {body}
      </Markdown>
  );
}

function formatMessageTime(iso?: string) {
  if (!iso) return null;
  const d = dayjs(iso);
  if (!d.isValid()) return null;
  return d.format("h:mma");
}

export default function Bubble({
  role = "user",
  attatchments = [],
  duration = 0,
  text: rawText = "",
  is_voice = false,
  compact = false,
  topic = false,
  createdAt,
  sendFailed = false,
  onRetry,
  showMessageMeta,
  replyQuote,
  onReply,
  hostChatDeepDive = false,
  linkMetadata = [],
  metaActions,
  reactions,
  reactionNames,
  onReact,
  onDeleteFile,
  card,
  sources,
  allowActions = true,
  failedLabel = "Couldn’t send.",
}: IBubbleProps) {

  const isUser = role === "user"
  // Memento's confirmation cards are shown as buttons, not as text.
  const { text, cards, dones } = useMemo(
    () => (isUser || !allowActions ? { text: rawText, cards: [], dones: [] } : splitConfirmations(rawText)),
    [allowActions, isUser, rawText],
  );
  const metaVisible = showMessageMeta ?? !compact;
  const showSourceCards = !isUser && !compact && allowActions;
  const timeLabel = metaVisible ? formatMessageTime(createdAt) : null;
  const canCopy = metaVisible && Boolean(text?.trim());
  const hasReplyableContent = Boolean(text?.trim() || card || !isEmpty(attatchments));
  const bubbleTimeTitle =
    metaVisible && createdAt && dayjs(createdAt).isValid()
      ? `Sent ${dayjs(createdAt).format("MMMM D, YYYY [at] h:mm A")}`
      : undefined;

  const handleCopy = useCallback(async () => {
    const t = (isUser ? text : joinReplyBubbles(text ?? "")).trim();
    if (!t) return;
    try {
      await navigator.clipboard.writeText(t);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy");
    }
  }, [isUser, text]);

  const { mins, secs } = useMemo(() => {
    if (!is_voice) return getDuration(0)
    return getDuration(duration)
  }, [is_voice, duration])
  const messageLinks = useMemo(
    () => buildConversationAssetIndex([{ text, link_metadata: linkMetadata }]).links,
    [linkMetadata, text],
  );
  // Pasted URLs sit above the bubble as cards, like other media.
  const { body, urls: sharedUrls } = useMemo(() => pullSharedLinks(text), [text]);
  const { stacked: stackedMedia, inline: inlineAttachments } = useMemo(
    () => splitStackedMedia(attatchments ?? []),
    [attatchments],
  );
  const hasTopMedia = Boolean(card || stackedMedia.length || sharedUrls.length);
  const showSurface =
    !hasTopMedia ||
    Boolean(body.trim() || replyQuote?.text?.trim() || inlineAttachments.length || cards.length || dones.length);
  // Memento may send a reply as a few bubbles; reactions and actions stay under the last.
  const bubbleParts = useMemo(() => (isUser ? [body] : splitReplyBubbles(body)), [body, isUser]);
  const leadingParts = bubbleParts.slice(0, -1);
  const mainBody = bubbleParts.at(-1) ?? "";
  const surfaceClass = cn(
    "w-fit max-w-full",
    !hostChatDeepDive && "sky-card",
    !isUser && "chat-reply-surface",
    topic && !isUser ? "p-0" : "rounded-[16px] px-3 py-2",
    (!topic || isUser) && (isUser && !compact ? "bg-fill-chat-user" : "bg-fill-neutral-weak"),
    !isUser && hostChatDeepDive && "border-l-[3px] border-stroke-brand-strong pl-3",
  );
  const bodyClass = cn(
    "flex min-w-0 max-w-full flex-col gap-2 break-words font-geist font-normal text-text-neutral-strong [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto",
    compact
      ? "text-[14px] leading-relaxed [&_p]:m-0 [&_p]:text-[14px] [&_p]:leading-relaxed"
      : "text-base leading-6 sm:leading-7 [&_p]:m-0 [&_p]:text-inherit [&_p]:leading-[inherit]",
  );

  if (!isUser && !card && !text.trim() && !cards.length && !dones.length && isEmpty(attatchments) && !is_voice) return null;

  return (
    <div
      className={cn(
        "group/bubble flex min-w-0 max-w-full flex-col space-y-1",
        !topic && "px-0 sm:px-1",
        isUser && "items-end",
      )}
      title={bubbleTimeTitle}
    >
      <div
        className={cn(
          "flex min-w-0 flex-col",
          isUser && "w-fit max-w-[min(380px,85%)] items-end",
          !isUser && (topic ? "w-fit max-w-full items-start" : "w-fit max-w-[75%] items-start"),
        )}
      >
        {/* Only as wide as the message, so reactions hold its corner however short it is. */}
        <div
          className={cn(
            "relative flex w-fit min-w-0 max-w-full flex-col",
            isUser ? "items-end" : "items-start",
            hasReactions(reactions) && "mt-3",
          )}
        >
        {card ? <div className={cn("flex w-full min-w-0 flex-col", isUser && "items-end", showSurface && "mb-1.5")}>{card}</div> : null}
        {stackedMedia.length ? (
          <div className={cn((showSurface || sharedUrls.length) && "mb-1.5")}>
            <ChatMediaGroup attachments={stackedMedia} sharedAt={createdAt} onDeleteFile={isUser ? onDeleteFile : undefined} />
          </div>
        ) : null}
        {sharedUrls.length ? (
          <div className={cn("flex w-full min-w-0 flex-col gap-1.5", isUser && "items-end", showSurface && "mb-1.5")}>
            {sharedUrls.map((url) => <ChatLinkCard key={url} href={url} links={messageLinks} />)}
          </div>
        ) : null}
        {showSurface ? leadingParts.map((part, index) => (
          <div key={index} data-chat-surface={topic ? "topic" : "ai"} className={cn(surfaceClass, "mb-1.5")}>
            <span className={bodyClass}>
              <ReplyMarkdown body={part} compact={compact} showSourceCards={showSourceCards} />
            </span>
          </div>
        )) : null}
        {showSurface ? <div
          data-chat-surface={isUser ? "user" : topic ? "topic" : "ai"}
          className={surfaceClass}
        >
          {isUser && replyQuote?.text?.trim() ? (
            <div className="mb-1 rounded-r-[3px] border-l-[3px] border-stroke-brand-strong bg-fill-neutral-weak pl-1">
              <p className="sr-only">
                Replying to{" "}
                {replyQuote.from ?? (replyQuote.role === "user" ? "your message" : "Memento")}
              </p>
              <p className="line-clamp-2 font-geist text-base leading-6 text-text-neutral-strong">
                {snippetReplyText(replyQuote.text, 160)}
              </p>
            </div>
          ) : null}
          {inlineAttachments.length ? (
            <div className={cn(body.trim() && "mb-1.5")}>
              <ChatMediaGroup attachments={inlineAttachments} sharedAt={createdAt} onDeleteFile={isUser ? onDeleteFile : undefined} />
            </div>
          ) : null}
          {mainBody.trim() ? <span className={bodyClass}>
            <ReplyMarkdown body={mainBody} compact={compact} showSourceCards={showSourceCards} />
          </span> : null}
          {dones.length ? (
            <div className={cn("flex flex-col gap-2", text.trim() && "mt-2")}>
              {dones.map((done, index) => <ChatDoneCard key={done.action ?? `${done.tool}:${index}`} done={done} />)}
            </div>
          ) : null}
          {cards.length ? (
            <div className={cn("flex flex-col gap-2", body.trim() && "mt-2")}>
              {cards.map((card) => <ChatConfirmCard key={String(card.args.confirmation ?? card.text)} card={card} />)}
            </div>
          ) : null}
        </div> : null}
        <ReactionBadges reactions={reactions} isUser={isUser} onReact={onReact} personName={reactionNames?.person} mementoName={reactionNames?.memento} />
        </div>
        {sources ?? (showSourceCards ? <ChatReplySources text={text} /> : null)}
        {metaVisible &&
          (timeLabel || canCopy || metaActions || onReact || (onReply && hasReplyableContent)) && (
            <div
            className={cn(
              "mt-1 flex w-fit max-w-full flex-wrap items-center gap-1 px-0.5",
              // With a mouse, the time and actions appear on hover or focus, and stay while a menu is open.
              "transition-opacity duration-150 motion-reduce:transition-none [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/bubble:opacity-100 [@media(hover:hover)]:group-focus-within/bubble:opacity-100 [@media(hover:hover)]:has-[[data-state=open]]:opacity-100",
              isUser && "justify-end",
              !isUser && "justify-start",
            )}
          >
            {timeLabel ? (
              <time
                className="font-geist text-sm text-text-neutral-weak"
                dateTime={createdAt}
              >
                {timeLabel}
              </time>
            ) : null}
            {canCopy ? (
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-text-neutral-weak transition-colors hover:bg-fill-neutral-weaker hover:text-text-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-weak"
                aria-label="Copy message"
              >
                <ChatDesignIcon name="copy" />
              </button>
            ) : null}
            {onReply && hasReplyableContent && !sendFailed ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onReply();
                }}
                className="inline-flex h-7 items-center gap-1 rounded-md px-1 font-geist text-sm font-normal text-text-neutral-weak transition-colors hover:bg-fill-neutral-weaker hover:text-text-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-weak"
                aria-label="Reply to message"
              >
                <ChatDesignIcon name="reply" />
                Reply
              </button>
            ) : null}
            {onReact && !sendFailed ? <ReactionPicker selected={reactions?.member} onReact={onReact} /> : null}
            {metaActions}
          </div>
        )}
        {isUser && sendFailed && onRetry ? (
          <div
            className={cn(
              "mt-2 flex max-w-[min(470px,100%)] flex-wrap items-center gap-2 px-0.5",
              "ml-auto justify-end",
            )}
          >
            <span className="font-inter text-xs text-text-error-strong">{failedLabel}</span>
            <button
              type="button"
              onClick={onRetry}
              className="font-inter text-xs font-semibold text-text-brand-strong underline-offset-2 hover:underline"
            >
              Retry
            </button>
          </div>
        ) : null}
        {
          is_voice &&
          <div className="mt-2 flex gap-2">
            <WaveIcon className={cn("size-[18px] text-icon-neutral-weaker", { "ml-auto size-[15px] text-text-neutral-weak": isUser })} />
            {
              isUser && (
                <span className="font-geist text-sm text-text-neutral-weak">
                  {mins}:{secs}
                </span>
              )
            }
          </div>
        }
      </div>
    </div>
  )
}


/** How long Memento seems to type before its next bubble. */
const BUBBLE_PAUSE_MS = 700;

export function TypingBubble({ text, streamDone, onFinish, modelLabel, topic }: ITypingBubbleProps) {
  const [displayLength, setDisplayLength] = useState(0);
  const [pausing, setPausing] = useState(false);
  const pausedUntil = useRef(0);
  const finishedTextRef = useRef("");
  const safeText = text || "";

  useEffect(() => {
    if (!safeText) {
      setDisplayLength(0);
      finishedTextRef.current = "";
      return;
    }
    const breaks = replyBubbleBreaks(safeText);

    const interval = setInterval(() => {
      const paused = Date.now() < pausedUntil.current;
      setPausing(paused);
      if (paused) return;
      setDisplayLength((prev) => {
        if (prev >= safeText.length) return prev;
        // Reveal 1-3 chars per tick for smoother typing.
        const next = Math.min(prev + (safeText.length - prev > 24 ? 3 : 1), safeText.length);
        // At a new bubble: finish this one, then wait a moment as if typing the next.
        const crossed = breaks.find((gap) => gap.start > prev && gap.start <= next);
        if (crossed) {
          pausedUntil.current = Date.now() + BUBBLE_PAUSE_MS;
          return crossed.end;
        }
        return next;
      });
    }, 16);

    return () => clearInterval(interval);
  }, [safeText]);

  useEffect(() => {
    if (!safeText) return;
    if (!streamDone) return;
    if (displayLength < safeText.length) return;
    if (finishedTextRef.current === safeText) return;
    finishedTextRef.current = safeText;
    onFinish(safeText);
  }, [displayLength, onFinish, safeText, streamDone]);

  return (
    <>
      <Bubble role="ai" topic={topic} text={safeText.slice(0, displayLength)} modelLabel={modelLabel} />
      {pausing ? <ChatTypingIndicator /> : null}
    </>
  );
}

export { ChatTypingIndicator as Typing } from "@/components/chat-typing-indicator";
