import DOMPurify from "isomorphic-dompurify";
import type { SharedItem, TalkTurn } from "@/api/people";
import type { IFile } from "@/utility/interface";
import { readReplyQuote, type ChatReplyQuote } from "@/utility/chat-reply-prompt";
import type { ConversationMessage } from "./conversation/conversation-messages";

const ATTACHMENT_BODY = "Shared an attachment";
const ATTACHMENT_TITLE = "Shared attachment";

/** A message sent from this page, until the shared space has it. */
export interface SentMessage {
  /** Also the request id, so a retry never asks twice. */
  id: string;
  text: string;
  attachments: IFile[];
  replyTo?: ChatReplyQuote;
  /** The shared memory this message is about. */
  aboutId?: string;
  created_at: string;
  /** Set once the other person can see it. */
  sharedId?: string;
  failed?: boolean;
}

export type ConnectionMessage = ConversationMessage & {
  item?: SharedItem;
  turn?: TalkTurn;
  sent?: SentMessage;
};

function plainBody(body: string) {
  return DOMPurify.sanitize(
    body.replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, "\n"),
    { ALLOWED_TAGS: [], ALLOWED_ATTR: [] },
  );
}

/** What someone typed, without the placeholders that fill empty messages. */
function messageText(item: SharedItem) {
  const body = plainBody(item.body).trim();
  const text = body === ATTACHMENT_BODY ? "" : body;
  const titled = item.title !== ATTACHMENT_TITLE && item.title !== body.slice(0, 80);
  return titled ? `**${item.title}**\n\n${text}`.trim() : text;
}

export const isPendingFile = (file: SharedItem["attachments"][number]) =>
  file.status === "processing" || file.status === "failed";

const time = (iso?: string) => Date.parse(iso ?? "") || 0;

/**
 * One conversation from its three sources: what both people shared, the private
 * replies from the Memento, and messages still on their way.
 */
export function buildConnectionMessages({
  items,
  turns,
  sent,
  userId,
  hasOlder,
  hiddenTurnId,
}: {
  items: SharedItem[];
  turns: TalkTurn[];
  sent: SentMessage[];
  userId?: string;
  /** Older shared items aren't loaded yet, so replies from before them wait too. */
  hasOlder: boolean;
  /** The reply currently being typed out. */
  hiddenTurnId?: string;
}): ConnectionMessage[] {
  const asked = new Map(turns.filter((turn) => turn.shared_input_id).map((turn) => [turn.shared_input_id, turn]));
  const sentByItem = new Map(sent.filter((message) => message.sharedId).map((message) => [message.sharedId, message]));
  const shown = new Set<string>();
  const messages: ConnectionMessage[] = [];

  for (const item of items) {
    // Pages can overlap when something new is shared between loads.
    if (shown.has(item.source_id)) continue;
    shown.add(item.source_id);
    const mine = item.contributor.user_id === userId;
    const question = asked.get(item.source_id);
    const outgoing = sentByItem.get(item.source_id);
    const story = item.source_type === "story";
    messages.push({
      _id: item.source_id,
      role: mine ? "user" : "ai",
      text: story ? "" : messageText(item),
      created_at: item.shared_date || item.original_date,
      is_voice: question?.is_voice,
      attachments: story
        ? []
        : (item.attachments
            .filter((file) => !isPendingFile(file))
            .map((file) => ({ ...file, thumbnail: file.thumbnail ?? undefined, name: item.title || "Attachment" })) as unknown as IFile[]),
      replyTo: outgoing?.replyTo ?? readReplyQuote(question?.text),
      sendFailed: outgoing?.failed,
      sent: outgoing,
      // Their Memento reacts to the private question behind a shared message.
      reactions: { ...item.reactions, memento: question?.reactions?.memento },
      item,
    });
  }

  const oldest = hasOlder && messages.length ? Math.min(...messages.map((message) => time(message.created_at))) : 0;
  for (const turn of turns) {
    // Your side of the exchange is already here as the shared item.
    if ((turn.role === "user" && turn.shared_input_id) || turn.id === hiddenTurnId) continue;
    if (time(turn.created_at) < oldest) continue;
    messages.push({
      _id: turn.id,
      role: turn.role,
      text: turn.text,
      created_at: turn.created_at,
      is_voice: turn.is_voice,
      reactions: turn.reactions,
      attachments: turn.attachments?.map((file) => ({ ...file, name: file.name || "Attachment" })) as unknown as IFile[],
      turn,
    });
  }
  messages.sort((a, b) => time(a.created_at) - time(b.created_at));

  for (const message of sent) {
    if (message.sharedId && shown.has(message.sharedId)) continue;
    // Never above what is already here, even when this device's clock runs behind.
    const last = messages.at(-1);
    const created_at = time(last?.created_at) > time(message.created_at) ? last!.created_at! : message.created_at;
    messages.push({
      role: "user",
      text: message.text,
      created_at,
      attachments: message.attachments,
      replyTo: message.replyTo,
      sendFailed: message.failed,
      sent: message,
    });
  }
  return messages;
}
