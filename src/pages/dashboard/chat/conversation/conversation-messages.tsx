import { Fragment, type ComponentProps, type ReactNode } from "react";
import dayjs from "dayjs";
import { dayDividerLabel } from "@/features/host-chat/month-navigation";
import { useIsSwiftLayout } from "@/hooks/use-layout-mode";
import { mergeVoiceTimeline } from "@/features/voice/timeline";
import type { VoiceTimelineEntry } from "@/features/voice/types";
import type { ChatReplyQuote } from "@/utility/chat-reply-prompt";
import type { IMessage } from "@/utility/interface";
import Bubble from "./bubble";
import { replyQuoteBodyFromMessage } from "./reply-quote-body";
import { VoiceSessionDivider, type VoiceSessionEvent } from "./voice-session-divider";

export type ConversationMessage = Partial<IMessage> & {
  replyTo?: ChatReplyQuote;
  sendFailed?: boolean;
};
export type BubbleProps = ComponentProps<typeof Bubble>;

/** Swift's day line: "Today", "Yesterday · Dec 21", "Sunday · Dec 20", and the year once it's another. */
function swiftDayLabel(iso: string) {
  const day = dayjs(iso);
  if (!day.isValid()) return "";
  const today = dayjs().startOf("day");
  if (day.isSame(today, "day")) return "Today";
  const date = day.format(day.year() === today.year() ? "MMM D" : "MMM D, YYYY");
  if (day.isSame(today.subtract(1, "day"), "day")) return `Yesterday · ${date}`;
  return `${day.format("dddd")} · ${date}`;
}

/** The messages of any chat, personal or with a connection: day and call dividers around the same bubbles. */
export function ConversationMessages<Message extends ConversationMessage>({
  messages,
  voiceEvents = [],
  liveTimeline = [],
  topic = false,
  hostChatDeepDive = false,
  onRetry,
  onReact,
  onReply,
  onDeleteFile,
  renderMessage,
}: {
  messages: Message[];
  voiceEvents?: VoiceSessionEvent[];
  liveTimeline?: VoiceTimelineEntry[];
  topic?: boolean;
  hostChatDeepDive?: boolean;
  onRetry?: (message: Message) => void;
  onReact?: (message: Message, emoji: string) => void;
  /** Delete a file from the member's own message. */
  onDeleteFile?: (message: Message, fileId: string) => Promise<void>;
  onReply?: (message: Message, quote: ChatReplyQuote) => void;
  /** Adds to a message; start from the props every chat uses. */
  renderMessage?: (message: Message, props: BubbleProps) => ReactNode;
}) {
  const swift = useIsSwiftLayout();
  let lastDayKey: string | null = null;
  let lastMonthKey: string | null = null;
  const dayLabel = (iso: string) => {
    const label = swift && !topic ? swiftDayLabel(iso) : topic ? dayjs(iso).format("MMMM D, YYYY") : dayDividerLabel(iso);
    return (
      <div
        data-chat-day=""
        className={topic ? "flex justify-center" : "flex justify-center py-2"}
        role="separator"
        aria-label={swift && !topic ? label : dayDividerLabel(iso)}
      >
        <span className={topic ? "font-geist text-xs leading-4 text-text-neutral-weaker opacity-70" : "px-3 py-1 font-inter text-xs font-normal text-text-neutral-weaker"}>
          {label}
        </span>
      </div>
    );
  };
  return (
    <>
      {voiceEvents.filter((event) => !event.afterMessage).map((event) => <VoiceSessionDivider key={event.id} active={event.active} />)}
      {mergeVoiceTimeline(messages, liveTimeline).map((row, i) => {
        if (row.kind !== "message") {
          const dividerDay = dayjs(row.created_at);
          const opensDay = dividerDay.isValid() && dividerDay.format("YYYY-MM-DD") !== lastDayKey;
          if (opensDay) lastDayKey = dividerDay.format("YYYY-MM-DD");
          return (
            <Fragment key={row.id}>
              {opensDay ? dayLabel(row.created_at) : null}
              <VoiceSessionDivider active={row.kind === "started"} />
            </Fragment>
          );
        }
        const m = row.message as Message;
        const failed = Boolean(m.sendFailed);
        const attachments = m.attachments ?? m.attatchments;
        const replyBody = replyQuoteBodyFromMessage(m.text, attachments);
        const iso = m.created_at;
        const day = iso && dayjs(iso).isValid() ? dayjs(iso) : null;
        const dayKey = day?.format("YYYY-MM-DD") ?? null;
        const monthKey = day?.format("YYYY-MM") ?? null;
        const showDayDivider = Boolean(dayKey && dayKey !== lastDayKey);
        if (showDayDivider) lastDayKey = dayKey;
        const showMonthAnchor = Boolean(monthKey && monthKey !== lastMonthKey);
        if (monthKey) lastMonthKey = monthKey;
        const props: BubbleProps = {
          topic,
          role: m.role,
          text: m.text ?? "",
          createdAt: iso,
          modelLabel: m.ai_model,
          attatchments: attachments,
          linkMetadata: m.link_metadata,
          sendFailed: failed,
          onRetry: failed && onRetry ? () => onRetry(m) : undefined,
          replyQuote: m.replyTo,
          hostChatDeepDive: hostChatDeepDive && m.role !== "user",
          reactions: m.reactions,
          onReact: onReact && m._id && !failed ? (emoji) => onReact(m, emoji) : undefined,
          onDeleteFile: onDeleteFile && m._id && m.role === "user" && !failed ? (fileId) => onDeleteFile(m, fileId) : undefined,
          onReply:
            onReply && replyBody
              ? () => onReply(m, { role: m.role === "user" ? "user" : "ai", text: replyBody })
              : undefined,
        };
        return (
          <Fragment key={`${m._id ?? "msg"}-${i}`}>
            {showDayDivider && iso ? dayLabel(iso) : null}
            <div id={showMonthAnchor ? `host-chat-anchor-${monthKey}` : undefined}>
              {renderMessage ? renderMessage(m, props) : <Bubble {...props} />}
            </div>
            {voiceEvents.filter((event) => event.afterMessage === m).map((event) => <VoiceSessionDivider key={event.id} active={event.active} />)}
          </Fragment>
        );
      })}
    </>
  );
}
