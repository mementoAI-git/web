import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import dayjs from "dayjs";
import type { Person, SharedItem } from "@/api/people";
import Spinner from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { VoiceTimelineEntry } from "@/features/voice/types";
import useIntersectionObserver from "@/hooks/use-intersection-observer";
import { storyDestination } from "@/lib/story-destination";
import { cn } from "@/utility";
import type { ChatReplyQuote } from "@/utility/chat-reply-prompt";
import { SharedItemDialog } from "../people/shared-item-dialog";
import Bubble from "./conversation/bubble";
import { ChatStoryCard } from "./conversation/chat-memory-links";
import { ConversationMessages, type BubbleProps } from "./conversation/conversation-messages";
import { isPendingFile, type ConnectionMessage, type SentMessage } from "./connection-messages";

function thumbnailOf(item?: SharedItem) {
  const ready = item?.attachments.filter((file) => !isPendingFile(file)) ?? [];
  return ready.find((file) => file.type?.startsWith("image/"))?.url || ready.find((file) => file.thumbnail)?.thumbnail || null;
}

function StoryCard({ id, title, item, detail }: { id: string; title: string; item?: SharedItem; detail: string }) {
  return (
    <ChatStoryCard
      source={{ kind: "story", id, to: storyDestination({ _id: id }), label: title }}
      preview={{ thumbnail: thumbnailOf(item), detail }}
    />
  );
}

/** A connection's messages, drawn by the same list as the personal chat. */
export function ConnectionTimeline({
  person,
  messages,
  items,
  userId,
  liveTimeline,
  hasOlder,
  loadingOlder,
  olderFailed,
  onLoadOlder,
  onReply,
  onReact,
  onRetry,
  onRemoved,
  children,
}: {
  person: Person;
  messages: ConnectionMessage[];
  items: SharedItem[];
  userId?: string;
  liveTimeline: VoiceTimelineEntry[];
  hasOlder: boolean;
  loadingOlder: boolean;
  olderFailed: boolean;
  onLoadOlder: () => void;
  onReply: (quote: ChatReplyQuote, aboutId?: string) => void;
  onReact: (message: ConnectionMessage, emoji: string) => void;
  onRetry: (message: SentMessage) => void;
  onRemoved: (sourceId: string) => void;
  children?: ReactNode;
}) {
  const [removing, setRemoving] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const atTop = useIntersectionObserver(top as React.RefObject<Element>);
  useEffect(() => {
    if (atTop && hasOlder && !loadingOlder && !olderFailed) onLoadOlder();
  }, [atTop, hasOlder, loadingOlder, olderFailed, onLoadOlder]);

  const theyWrote = items.some((item) => item.contributor.user_id !== userId);
  const speakerOf = ({ item, role }: ConnectionMessage) => {
    if (role === "user" || !theyWrote) return null;
    return item ? item.contributor.name : `${person.name}’s Memento`;
  };

  const renderMessage = (message: ConnectionMessage, props: BubbleProps) => {
    const { item, turn, sent } = message;
    const previous = messages[messages.indexOf(message) - 1];
    const from = item && item.contributor.user_id !== userId ? item.contributor : null;
    // Once the other person has written here, say whether it's them or their Memento, once per run.
    const speaker = speakerOf(message);
    const named = speaker && (!previous || speakerOf(previous) !== speaker);
    const story = item?.source_type === "story" ? item : null;
    const pending = story ? [] : (item?.attachments.filter(isPendingFile) ?? []);
    const pendingFailed = pending.some((file) => file.status === "failed");
    const pendingNote = pending.length ? (
      <p className={cn("px-1 text-xs", pendingFailed ? "text-text-error-strong" : "text-text-neutral-weak")}>
        {pendingFailed ? "This media couldn’t be processed." : "Media is still processing."}
      </p>
    ) : null;
    const reply = props.onReply;
    return (
      <>
        {named ? <p className="mb-1 px-1 pt-2 font-geist text-xs text-text-neutral-weak">{speaker}</p> : null}
        <Bubble
          {...props}
          allowActions={false}
          reactionNames={{ person: person.name, memento: `${person.name}’s Memento` }}
          failedLabel={sent?.sharedId ? "Shared, but their Memento couldn’t reply." : undefined}
          onReply={story ? () => onReply({ role: "ai", text: story.title, from: "a shared memory" }, story.source_id) : reply}
          sources={
            turn?.citations.length ? (
              <nav aria-label="Sources" className="mt-1.5 flex max-w-full flex-wrap gap-2">
                {turn.citations.map((source) => (
                  <StoryCard
                    key={source.source_id}
                    id={source.source_id}
                    title={source.title}
                    item={items.find((candidate) => candidate.source_id === source.source_id)}
                    detail="Shared memory"
                  />
                ))}
              </nav>
            ) : undefined
          }
          card={
            story ? (
              <StoryCard
                id={story.source_id}
                title={story.title}
                item={story}
                detail={`${from ? "Shared" : "You shared"} a memory · ${dayjs(message.created_at).format("MMM D")}`}
              />
            ) : (
              pendingNote
            )
          }
          metaActions={
            item?.can_remove ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" className="size-7 rounded-md text-text-neutral-weak" aria-label="Message actions">
                    <MoreHorizontal aria-hidden />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="people-menu bg-bg-neutral text-text-neutral-strong">
                  <DropdownMenuItem className="text-text-error-strong" onSelect={() => setRemoving(item.source_id)}>
                    {story ? "Remove from this chat" : "Remove message"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : undefined
          }
        />
      </>
    );
  };

  return (
    <div role="log" aria-label={`Conversation with ${person.name}’s Memento`} className="w-full min-w-0 max-w-full flex-1 space-y-1">
      {loadingOlder ? (
        <div className="flex items-center justify-center gap-1.5 py-3 text-sm text-text-neutral-weaker">
          <span>Loading more messages...</span>
          <Spinner loading className="!size-3" />
        </div>
      ) : null}
      {olderFailed && !loadingOlder ? (
        <div className="flex justify-center py-3">
          <Button variant="outline" onClick={onLoadOlder}>Retry loading messages</Button>
        </div>
      ) : null}
      <div ref={top} className="h-1 w-full" />
      <ConversationMessages
        messages={messages}
        liveTimeline={liveTimeline}
        onReact={onReact}
        onRetry={(message) => message.sent && onRetry(message.sent)}
        onReply={(message, quote) => {
          const from = message.item && message.role !== "user" ? `${message.item.contributor.name}’s message` : undefined;
          onReply(from ? { ...quote, from } : quote, message.item?.source_id);
        }}
        renderMessage={renderMessage}
      />
      {children}
      <div className="h-5 w-full" />
      {removing ? (
        <SharedItemDialog
          person={person}
          sourceId={removing}
          sharedChat
          confirmRemoval
          onClose={() => setRemoving(null)}
          onRemoved={() => onRemoved(removing)}
        />
      ) : null}
    </div>
  );
}
