/**
 * Chat reactions, saved on the message so web and the app agree: the
 * member's own reaction on any message, and the reaction your Memento
 * sometimes leaves on something the member shared.
 */
import endpoint from "@/api/endpoint";
import { deleteFetcher, putFetcher } from "@/api/fetcher";
import type { IMessage } from "@/utility/interface";

/** Same quick reactions as the app's tapback. */
export const QUICK_MESSAGE_REACTIONS = ["💛", "👍", "⚡"] as const;

/** `person` is the other person's, in a chat with a connection. */
export type MessageReactions = { member?: string; memento?: string; person?: string };

export function hasReactions(reactions?: MessageReactions): reactions is MessageReactions {
  return Boolean(reactions?.member || reactions?.memento || reactions?.person);
}

/** Choosing the current reaction again removes it; another one replaces it. */
export function toggleReaction(current: string | undefined, next: string): string | null {
  return current === next ? null : next;
}

export async function saveMessageReaction(messageId: string, emoji: string | null): Promise<void> {
  await putFetcher(endpoint.messageReaction.replace(":id", messageId), { arg: { emoji } });
}

/** Sent on window when a chat file is deleted, so an open chat drops it wherever the delete started. */
export const CHAT_FILE_DELETED = "memento:chat-file-deleted";
export type ChatFileDeleted = { messageId: string; fileId: string; deleted: boolean };

/** Deletes a file the member sent. `deleted`: the message had nothing else in it and is gone too. */
export async function deleteMessageFile(messageId: string, fileId: string): Promise<{ deleted: boolean }> {
  const result = await deleteFetcher(
    endpoint.messageAttachment.replace(":id", messageId).replace(":fileId", fileId),
    { arg: {} },
  );
  const deleted = Boolean((result?.data as { deleted?: boolean } | undefined)?.deleted);
  window.dispatchEvent(new CustomEvent<ChatFileDeleted>(CHAT_FILE_DELETED, { detail: { messageId, fileId, deleted } }));
  return { deleted };
}

/** The message without that file, or null when nothing is left of it. */
export function withoutFile<T extends Partial<IMessage>>(message: T, fileId: string, deleted: boolean): T | null {
  if (deleted) return null;
  const drop = (files?: IMessage["attachments"]) => files?.filter((file) => file._id !== fileId);
  return { ...message, attachments: drop(message.attachments), attatchments: drop(message.attatchments) };
}

/**
 * Brings saved copies into the chat: messages sent here get their ids, and
 * every message picks up its reactions (your Memento reacts just after replying).
 * Matching runs newest first by role and text, so repeated words stay in order.
 */
export function mergeSavedMessages(
  current: Partial<IMessage>[],
  saved: Partial<IMessage>[],
): Partial<IMessage>[] {
  const byId = new Map(saved.filter((message) => message._id).map((message) => [message._id, message]));
  const unclaimed = [...saved].reverse().filter((message) => message._id);
  const claimed = new Set<string>();
  let changed = false;
  const next = [...current];
  for (let index = next.length - 1; index >= 0; index -= 1) {
    const message = next[index];
    let match = message._id ? byId.get(message._id) : undefined;
    if (!match && !message._id) {
      match = unclaimed.find(
        (candidate) =>
          !claimed.has(String(candidate._id)) &&
          candidate.role === message.role &&
          (candidate.text ?? "").trim() === (message.text ?? "").trim(),
      );
    }
    if (!match?._id) continue;
    claimed.add(match._id);
    const reactions = match.reactions;
    const sameReactions = JSON.stringify(reactions ?? null) === JSON.stringify(message.reactions ?? null);
    if (message._id === match._id && sameReactions) continue;
    next[index] = {
      ...message,
      _id: match._id,
      created_at: message.created_at ?? match.created_at,
      reactions,
    };
    changed = true;
  }
  return changed ? next : current;
}
