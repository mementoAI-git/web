import { lazy, Suspense, useState } from "react";
import { Plus, SmilePlus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useTheme } from "@/contexts/theme";
import { hasReactions, QUICK_MESSAGE_REACTIONS, type MessageReactions } from "@/features/chat/message-reactions";
import { cn } from "@/utility";

// The full picker is large; load it only when someone asks for more.
const EmojiPicker = lazy(async () => {
  const [{ default: Picker }, { default: data }] = await Promise.all([
    import("@emoji-mart/react"),
    import("@emoji-mart/data"),
  ]);
  return {
    default: (props: { theme: string; onEmojiSelect: (emoji: { native: string }) => void }) => (
      <Picker data={data} previewPosition="none" {...props} />
    ),
  };
});

const metaButton =
  "inline-flex size-7 shrink-0 items-center justify-center rounded-md text-text-neutral-weak transition-colors hover:bg-fill-neutral-weaker hover:text-text-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-weak";

/**
 * React to a message. On a phone the app uses press-and-hold; on the web the
 * reaction lives with Copy and Reply under each message and opens a small
 * tapback: the app's quick reactions and + for every emoji.
 */
export function ReactionPicker({
  selected,
  onReact,
  trigger,
}: {
  selected?: string;
  onReact: (emoji: string) => void;
  /** Defaults to the smiley button in the message row. */
  trigger?: (props: { "aria-label": string }) => React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const { resolvedTheme } = useTheme();
  const choose = (emoji: string) => {
    onReact(emoji);
    setOpen(false);
    setMore(false);
  };
  const label = selected ? `Your reaction ${selected}. Change reaction` : "React to message";
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setMore(false);
      }}
    >
      <PopoverTrigger asChild>
        {trigger ? (
          trigger({ "aria-label": label })
        ) : (
          <button type="button" className={metaButton} aria-label={label} title="React">
            <SmilePlus className="size-4" aria-hidden />
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={6}
        className={cn("w-auto rounded-full p-1", more && "overflow-hidden rounded-2xl p-0")}
      >
        {more ? (
          <Suspense fallback={<p className="p-4 text-sm text-text-neutral-weak">Loading emoji…</p>}>
            <EmojiPicker theme={resolvedTheme} onEmojiSelect={(emoji) => choose(emoji.native)} />
          </Suspense>
        ) : (
          <div role="toolbar" aria-label="Reactions" className="flex items-center gap-0.5">
            {QUICK_MESSAGE_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                aria-label={`React with ${emoji}`}
                aria-pressed={selected === emoji}
                onClick={() => choose(emoji)}
                className={cn(
                  "flex size-10 items-center justify-center rounded-full text-xl leading-none motion-safe:transition-transform motion-safe:duration-150 hover:bg-fill-neutral-weak motion-safe:hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-weak",
                  selected === emoji && "bg-fill-neutral-weak",
                )}
              >
                {emoji}
              </button>
            ))}
            <button
              type="button"
              aria-label="More reactions"
              onClick={() => setMore(true)}
              className="flex size-10 items-center justify-center rounded-full text-icon-neutral-weak hover:bg-fill-neutral-weak hover:text-icon-neutral-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-weak"
            >
              <Plus className="size-5" aria-hidden />
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

const badge =
  "inline-flex h-7 min-w-7 items-center justify-center rounded-full border border-stroke-neutral-weak bg-bg-raised px-1.5 text-[15px] leading-none shadow-sm";

/**
 * Reactions sit on the bubble's top inner corner, clear of the time, Copy and
 * Reply row below it: the member's own (tap to change it) and the one your
 * Memento left on something they shared. The parent must be `relative`.
 */
export function ReactionBadges({
  reactions,
  isUser,
  onReact,
  personName = "They",
  mementoName = "Your Memento",
}: {
  reactions?: MessageReactions;
  isUser: boolean;
  onReact?: (emoji: string) => void;
  personName?: string;
  mementoName?: string;
}) {
  if (!hasReactions(reactions)) return null;
  return (
    <div
      className={cn(
        "absolute -top-4 z-[1] flex gap-1 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-75 motion-safe:duration-200",
        isUser ? "-left-2.5" : "-right-2.5",
      )}
    >
      {reactions.memento ? (
        <span className={badge} role="img" aria-label={`${mementoName} reacted ${reactions.memento}`} title={`${mementoName} reacted`}>
          {reactions.memento}
        </span>
      ) : null}
      {reactions.person ? (
        <span className={badge} role="img" aria-label={`${personName} reacted ${reactions.person}`} title={`${personName} reacted`}>
          {reactions.person}
        </span>
      ) : null}
      {reactions.member ? (
        onReact ? (
          <ReactionPicker
            selected={reactions.member}
            onReact={onReact}
            trigger={(props) => (
              <button type="button" {...props} className={cn(badge, "hover:bg-fill-neutral-weak focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-weak")}>
                {reactions.member}
              </button>
            )}
          />
        ) : (
          <span className={badge} role="img" aria-label={`Your reaction ${reactions.member}`}>
            {reactions.member}
          </span>
        )
      ) : null}
    </div>
  );
}
