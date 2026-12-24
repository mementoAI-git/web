import { useSearchParams } from "react-router-dom";
import {
  CHAT_CONTENT_LAYOUT,
  CHAT_CONTENT_INSET,
  CHAT_COMPOSER_LAYOUT,
  CHAT_COMPOSER_FOOTER,
  CHAT_SCROLL_LAYOUT,
} from "./conversation/chat-layout";
import Loader from "./conversation/loader";
import { ChatEmptyState } from "./conversation/chat-empty-state";
import { Typing, TypingBubble } from "./conversation/bubble";
import { cn } from "@/utility";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { Image, BookOpen, AudioLines } from "lucide-react";
import {
  getPeople,
  getTalk,
  getSpace,
  addContribution,
  saveConnectionReaction,
  sendTalk,
  PEOPLE_ENDPOINT,
  type Person,
  type SpaceResponse,
  type TalkTurn,
} from "@/api/people";
import { useStore } from "@/hooks/use-store";
import { useVoiceSession } from "@/contexts/voice-session";
import {
  ConversationChatinput,
  type IOnSendPayload,
} from "@/components/Chatinput";
import { toast } from "sonner";
import { toggleReaction } from "@/features/chat/message-reactions";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/user-avatar";
import { buildPromptWithReplyQuote, type ChatReplyQuote } from "@/utility/chat-reply-prompt";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ConnectionSettingsDialog } from "../people/connection-settings";
import { ChatSwitcher } from "./chat-switcher";
import { ConnectionDetailsDialog } from "./connection-details-dialog";
import { ConnectionTimeline } from "./connection-timeline";
import { buildConnectionMessages, type ConnectionMessage, type SentMessage } from "./connection-messages";

/** The longest message the talk service accepts, quote included. */
const TALK_TEXT_LIMIT = 4000;

export function ConnectionChat({ personId }: { personId: string }) {
  const { user } = useStore();
  const { data, error, isLoading, mutate } = useSWR(
    user?._id ? [PEOPLE_ENDPOINT, user._id] : null,
    getPeople,
    { refreshInterval: 15000 },
  );
  const person = data?.connections.find(
    (person) => person.user_id === personId,
  );
  if (error)
    return (
      <div role="alert" className="m-auto p-8">
        <p>Couldn’t load this connection.</p>
        <Button onClick={() => void mutate()}>Try again</Button>
      </div>
    );
  if (isLoading || !data)
    return (
      <>
        <p role="status" className="sr-only">Loading your connection…</p>
        <Loader />
      </>
    );
  if (!person)
    return (
      <div className="m-auto space-y-4 p-8 text-center">
        <p>This connection is no longer available.</p>
        <ChatSwitcher />
      </div>
    );
  return (
    <ConnectionConversation key={`${user?._id}:${personId}`} person={person} />
  );
}

function ConnectionConversation({ person }: { person: Person }) {
  const { user } = useStore();
  const voice = useVoiceSession();
  const [params, setParams] = useSearchParams();
  const detailsOpen = params.get("details") === "1";
  const closeDetails = () =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("details");
        return next;
      },
      { replace: true },
    );
  const acknowledgementKey = `connection-introduction:v1:${user?._id}:${person.user_id}`;
  const [understood, setUnderstood] = useState(() => {
    try {
      return localStorage.getItem(acknowledgementKey) === "understood";
    } catch {
      return false;
    }
  });
  const composer = useRef<HTMLDivElement>(null);
  const needsIntroduction = person.memento_state !== "active" && !understood;
  const acknowledge = () => {
    try {
      localStorage.setItem(acknowledgementKey, "understood");
    } catch {
      /* Continue for this visit if storage is unavailable. */
    }
    setUnderstood(true);
  };
  const { data, error, isLoading, mutate } = useSWR(
    ["people-talk", user?._id, person.user_id],
    () => getTalk(person.user_id),
    { refreshInterval: 15000, shouldRetryOnError: false },
  );
  const {
    data: spacePages,
    error: spaceError,
    isValidating: spaceValidating,
    size: spaceSize,
    setSize: setSpaceSize,
    mutate: mutateSpace,
  } = useSWRInfinite<SpaceResponse>(
    (index: number, previous: SpaceResponse | null) =>
      previous && !previous.has_next_page
        ? null
        : ["people-space", user?._id, person.user_id, index + 1, "All"],
    ([, , , page]: [string, string, string, number]) =>
      getSpace(person.user_id, page, "All"),
    // Every page refreshes together: a new message moves older ones along.
    { refreshInterval: 15000, shouldRetryOnError: false, revalidateAll: true },
  );
  const items = useMemo(() => spacePages?.flatMap((page) => page.items) ?? [], [spacePages]);
  const hasOlder = Boolean(spacePages?.at(-1)?.has_next_page);
  const loadingOlder = Boolean(spacePages && spacePages.length < spaceSize && spaceValidating);
  const loadOlder = useCallback(() => {
    if (spacePages && spacePages.length < spaceSize) void mutateSpace();
    else void setSpaceSize((size) => size + 1);
  }, [mutateSpace, setSpaceSize, spacePages, spaceSize]);
  const restoreIdentityFocus = (event: Event) => {
    event.preventDefault();
    document
      .querySelector<HTMLButtonElement>(
        ".navigation-header [data-connection-details]",
      )
      ?.focus();
  };
  const [overlay, setOverlay] = useState<"edit" | "remove" | null>(null);
  const [reply, setReply] = useState<{ quote: ChatReplyQuote; aboutId?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<SentMessage[]>([]);
  /** The newest reply, while it types out as in the personal chat. */
  const [typingReply, setTypingReply] = useState<TalkTurn | null>(null);
  const sending = useRef(false);
  const mounted = useRef(true);
  const active = Boolean(data && !error);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  // The shared copy has arrived, so the local one isn't needed.
  useEffect(() => {
    const arrived = new Set(items.map((item) => item.source_id));
    const done = (message: SentMessage) =>
      !busy && !message.failed && message.sharedId && arrived.has(message.sharedId);
    setSent((current) => (current.some(done) ? current.filter((message) => !done(message)) : current));
  }, [items, busy]);
  const loading = isLoading || (!spacePages && !spaceError);
  const scroller = useRef<HTMLDivElement>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);
  const view = useRef({ top: 0, height: 0 });
  // Late-loading images grow the timeline, so stay on the newest message unless the reader has scrolled up.
  useEffect(() => {
    const root = scroller.current;
    const content = timeline.current;
    if (!root || !content || typeof ResizeObserver === "undefined") return;
    const onScroll = () => {
      const top = root.scrollTop;
      if (root.scrollHeight - top - root.clientHeight < 80) pinned.current = true;
      else if (top < view.current.top) pinned.current = false;
      view.current = { top, height: root.scrollHeight };
    };
    const observer = new ResizeObserver(() => {
      if (pinned.current) root.scrollTop = root.scrollHeight;
      view.current = { top: root.scrollTop, height: root.scrollHeight };
    });
    root.addEventListener("scroll", onScroll, { passive: true });
    observer.observe(content);
    return () => {
      root.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [loading]);
  // Older messages open above; keep the reader on the line they were reading.
  const pageCount = spacePages?.length ?? 0;
  const shownPages = useRef(pageCount);
  useLayoutEffect(() => {
    const root = scroller.current;
    const added = shownPages.current > 0 && pageCount > shownPages.current;
    shownPages.current = pageCount;
    if (!root || !added || pinned.current) return;
    root.scrollTop = view.current.top + root.scrollHeight - view.current.height;
  }, [pageCount]);
  useEffect(() => {
    if (!active && voice?.connectionPersonId === person.user_id) voice.end();
  }, [active, person.user_id, voice]);
  useEffect(() => {
    if (voice?.connectionPersonId === person.user_id) {
      void mutate();
      void mutateSpace();
    }
  }, [
    voice?.timeline.length,
    voice?.connectionPersonId,
    person.user_id,
    mutate,
    mutateSpace,
  ]);
  const update = (id: string, change: Partial<SentMessage>) =>
    setSent((current) => current.map((message) => (message.id === id ? { ...message, ...change } : message)));
  /** Shares the message with both people, then asks for the private reply. Retrying picks up where it stopped. */
  const deliver = async (message: SentMessage) => {
    if (!active || sending.current) return;
    sending.current = true;
    setBusy(true);
    setTypingReply(null);
    pinned.current = true;
    update(message.id, { failed: false });
    const attachments = message.attachments.map((file) => file._id);
    const hasType = (type: string) => message.attachments.some((file) => file.type?.startsWith(type));
    let sharedId = message.sharedId;
    try {
      if (!sharedId) {
        const shared = await addContribution(person.user_id, {
          title: message.text.trim().slice(0, 80) || "Shared attachment",
          body: message.text || "Shared an attachment",
          kind: hasType("video/") ? "video" : hasType("image/") ? "photo" : hasType("audio/") ? "voice" : "note",
          attachments,
        });
        sharedId = shared.source_id;
        if (mounted.current) update(message.id, { sharedId });
        void mutateSpace().catch(() => undefined);
      }
      const quoteRoom = Math.max(0, TALK_TEXT_LIMIT - message.text.trim().length - 200);
      const turn = await sendTalk(person.user_id, {
        // The quote goes only to the Memento; the other person sees just your words.
        text: quoteRoom
          ? buildPromptWithReplyQuote(message.text, message.replyTo, Math.min(1500, quoteRoom))
          : message.text,
        attachments,
        request_id: message.id,
        source_id: message.aboutId || sharedId,
        shared_input_id: sharedId,
        shared_space: true,
      });
      if (!mounted.current) return;
      if (turn.text?.trim()) setTypingReply(turn);
      void mutate(
        (current) =>
          current && { ...current, turns: [...current.turns.filter((saved) => saved.id !== turn.id), turn] },
      ).catch(() => undefined);
    } catch {
      if (mounted.current) update(message.id, { failed: true });
    } finally {
      sending.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  const send = ({ text, attachments = [], replyTo }: IOnSendPayload) => {
    if (!active || sending.current || (!text.trim() && !attachments.length)) return;
    const message: SentMessage = {
      id: crypto.randomUUID(),
      text,
      attachments,
      replyTo: replyTo?.text?.trim() ? replyTo : undefined,
      aboutId: replyTo ? reply?.aboutId : undefined,
      created_at: new Date().toISOString(),
    };
    setSent((current) => [...current, message]);
    setReply(null);
    void deliver(message);
  };
  const react = async ({ item, turn, reactions }: ConnectionMessage, emoji: string) => {
    const before = reactions?.member;
    const next = toggleReaction(before, emoji);
    const apply = (member: string | undefined) => {
      if (item)
        return mutateSpace(
          (pages) =>
            pages?.map((page) => ({
              ...page,
              items: page.items.map((row) =>
                row.source_id === item.source_id ? { ...row, reactions: { ...row.reactions, member } } : row,
              ),
            })),
          { revalidate: false },
        );
      return mutate(
        (current) =>
          current && {
            ...current,
            turns: current.turns.map((row) =>
              row.id === turn?.id ? { ...row, reactions: { ...row.reactions, member } } : row,
            ),
          },
        { revalidate: false },
      );
    };
    const target = item ? { kind: "item" as const, id: item.source_id } : turn && { kind: "turn" as const, id: turn.id };
    if (!target) return;
    void apply(next ?? undefined);
    try {
      await saveConnectionReaction(person.user_id, target, next);
    } catch {
      void apply(before);
      toast.error("Couldn’t save your reaction. Try again.");
    }
  };
  // Their Memento may react a moment after replying, as in the personal chat.
  const lastReply = data?.turns.at(-1)?.id;
  const firstReply = useRef<string | null>(null);
  useEffect(() => {
    if (!lastReply) return;
    firstReply.current ??= lastReply;
    if (firstReply.current === lastReply) return;
    const timer = setTimeout(() => void mutate().catch(() => undefined), 4000);
    return () => clearTimeout(timer);
  }, [lastReply, mutate]);
  const startVoice = () => {
    closeDetails();
    voice?.start({
      connectionPersonId: person.user_id,
      history: data?.turns
        .filter((turn) => turn.available)
        .map(({ role, text }) => ({ role, text })),
    });
  };
  const firstName = person.name.trim().split(/\s+/)[0];
  const messages = useMemo(
    () =>
      buildConnectionMessages({
        items,
        turns: data?.turns ?? [],
        sent,
        userId: user?._id,
        hasOlder,
        hiddenTurnId: typingReply?.id,
      }),
    [items, data?.turns, sent, user?._id, hasOlder, typingReply?.id],
  );
  // The dividers for a call on this page; its words arrive with the shared messages.
  const liveTimeline = useMemo(
    () =>
      voice?.timeline.filter(
        (entry) => entry.kind !== "message" && entry.connectionPersonId === person.user_id,
      ) ?? [],
    [voice?.timeline, person.user_id],
  );
  const firstConversation = active && !spaceError && !messages.length && !busy && !typingReply;
  return (
    <section
      aria-label={`${person.name}’s Memento`}
      className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background text-text-neutral-strong"
    >
      {loading ? (
        <>
          <p role="status" className="sr-only">Loading your conversation…</p>
          <Loader />
        </>
      ) : (
      <div ref={scroller} className={CHAT_SCROLL_LAYOUT}>
        <div ref={timeline} className={cn(CHAT_CONTENT_LAYOUT, CHAT_CONTENT_INSET)}>
          {spaceError && !spacePages && (
            <div role="alert" className="py-4 text-center">
              <Button variant="outline" onClick={() => void mutateSpace()}>
                Retry loading shared memories
              </Button>
            </div>
          )}
          {error ? (
            <div role="alert" className="py-12 text-center">
              <p>Couldn’t load your conversation.</p>
              <Button variant="outline" onClick={() => void mutate()}>
                Try again
              </Button>
            </div>
          ) : firstConversation ? (
            <ChatEmptyState
              avatar={
                <UserAvatar
                  alt=""
                  size="lg"
                  className="!size-16"
                  userId={person.user_id}
                  name={person.name}
                  src={person.avatar_url}
                />
              }
              title={`Start a conversation with ${firstName}’s Memento`}
              description={
                person.memento_state === "active"
                  ? `Ask about the stories, memories, and experiences ${firstName} has chosen to share with you.`
                  : `Share a memory with ${firstName}’s Memento, or let it ask you a question to get started.`
              }
              prompts={
                person.memento_state === "active"
                  ? [
                      `What was it like growing up as ${firstName}?`,
                      `What are some of ${firstName}’s core values?`,
                    ]
                  : [
                      "Help me share a memory. Ask me one question to get started.",
                      "Ask me a question about a moment we spent together.",
                    ]
              }
              onPrompt={(text) => send({ text })}
            />
          ) : (
            <ConnectionTimeline
              person={person}
              messages={messages}
              items={items}
              userId={user?._id}
              liveTimeline={liveTimeline}
              hasOlder={hasOlder}
              loadingOlder={loadingOlder}
              olderFailed={Boolean(spaceError && spacePages)}
              onLoadOlder={loadOlder}
              onReply={(quote, aboutId) => setReply({ quote, aboutId })}
              onReact={(message, emoji) => void react(message, emoji)}
              onRetry={(message) => void deliver(message)}
              onRemoved={(sourceId) => {
                setSent((current) => current.filter((message) => message.sharedId !== sourceId));
                void mutateSpace().catch(() => undefined);
              }}
            >
              {busy ? (
                <Typing />
              ) : typingReply ? (
                <TypingBubble text={typingReply.text} streamDone onFinish={() => setTypingReply(null)} />
              ) : null}
            </ConnectionTimeline>
          )}
        </div>
        {data && !error && (
          <div className={cn(CHAT_COMPOSER_FOOTER, "pt-1")}>
            <div ref={composer} className={cn(CHAT_COMPOSER_LAYOUT, "px-3")}>
              <ConversationChatinput
                loading={busy}
                connectionPersonId={person.user_id}
                placeholder={`Ask ${person.name}’s Memento anything…`}
                inputClassName="!text-sm sm:!text-base"
                onSend={send}
                replyQuote={reply?.quote ?? null}
                onClearReplyQuote={() => setReply(null)}
                draftStorageKey={`connection-draft:${user?._id}:${person.user_id}`}
                history={data?.turns
                  .filter((turn) => turn.available)
                  .map(({ role, text }) => ({ role, text }))}
              />
            </div>
          </div>
        )}
      </div>
      )}
      {needsIntroduction && (
        <Dialog open>
          <DialogContent
            className="people-dialog"
            showCloseButton={false}
            onEscapeKeyDown={(event) => event.preventDefault()}
            onInteractOutside={(event) => event.preventDefault()}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              composer.current?.querySelector("textarea")?.focus();
            }}
          >
            <div aria-hidden="true" className="relative mx-auto mt-2 h-28 w-48">
              <div className="absolute left-1 top-4 flex h-20 w-16 -rotate-12 flex-col items-center justify-center gap-2 rounded-lg border border-stroke-neutral-weak bg-bg-raised shadow-sm">
                <BookOpen
                  className="size-6 text-text-neutral-weaker"
                  strokeWidth={1.5}
                />
                <span className="h-1 w-8 rounded-full bg-fill-neutral-weak" />
              </div>
              <div className="absolute right-1 top-4 flex h-20 w-16 rotate-12 flex-col items-center justify-center gap-2 rounded-lg border border-stroke-neutral-weak bg-bg-raised shadow-sm">
                <AudioLines
                  className="size-6 text-text-neutral-weaker"
                  strokeWidth={1.5}
                />
                <span className="h-1 w-8 rounded-full bg-fill-neutral-weak" />
              </div>
              <div className="absolute left-1/2 top-1 flex h-24 w-20 -translate-x-1/2 -rotate-3 flex-col gap-2 rounded-lg border border-stroke-neutral-weak bg-bg-raised p-2 shadow-sm">
                <div className="flex flex-1 items-center justify-center rounded bg-fill-neutral-weak">
                  <Image
                    className="size-8 text-text-brand-strong"
                    strokeWidth={1.5}
                  />
                </div>
                <span className="h-1 w-9 rounded-full bg-fill-neutral-weak" />
              </div>
            </div>
            <DialogHeader>
              <DialogTitle>
                {person.name}’s Memento is still getting started
              </DialogTitle>
              <DialogDescription>
                You can chat, call, and share memories here. As {person.name}{" "}
                shares more, their Memento will have more context to draw from.
              </DialogDescription>
            </DialogHeader>
            <Button onClick={acknowledge}>I understand</Button>
          </DialogContent>
        </Dialog>
      )}
      {detailsOpen && (
        <ConnectionDetailsDialog
          person={person}
          onClose={closeDetails}
          onCloseAutoFocus={restoreIdentityFocus}
          onStartVoice={active ? startVoice : undefined}
          onEdit={() => {
            closeDetails();
            setOverlay("edit");
          }}
          onRemove={() => {
            closeDetails();
            setOverlay("remove");
          }}
        />
      )}
      {overlay && (
        <ConnectionSettingsDialog
          person={person}
          initialAction={overlay === "remove" ? "remove" : undefined}
          onClose={() => {
            setOverlay(null);
            // A new name shows on their messages too.
            void mutateSpace().catch(() => undefined);
          }}
        />
      )}
    </section>
  );
}
