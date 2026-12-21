import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { getProfileAvatarUrl } from "@/utility/profile-avatar";
import { useDigitalMind } from "@/features/chat/digital-mind";
import { DigitalMindAvatar } from "@/features/chat/digital-mind-avatar";
import { useStore } from "@/hooks/use-store";

/** The mobile app's three suggestions; choosing one sends it as the first message. */
const CHAT_STARTER_PROMPTS = [
  "Help me write down a memory as a story.",
  "What should I write about today?",
  "What have you learned about me so far?",
] as const;

export function ChatEmptyState({
  onPrompt,
  avatar,
  title = "What shall we talk about?",
  description,
  prompts = CHAT_STARTER_PROMPTS,
}: {
  onPrompt: (prompt: string) => void;
  /** Whose Memento this is; yours by default. */
  avatar?: ReactNode;
  title?: string;
  description?: string;
  prompts?: readonly string[];
}) {
  const { user } = useStore();
  const mind = useDigitalMind(user?._id);
  const name =
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.nickname;

  return (
    <section className="mx-auto flex w-full max-w-[490px] flex-1 flex-col items-center justify-center gap-6 px-4 py-8 text-center">
      <div className="flex w-full flex-col items-center gap-3">
        {avatar ?? (
          <DigitalMindAvatar
            profile={mind}
            size={64}
            userId={user?._id}
            userName={name}
            userImage={getProfileAvatarUrl(user)}
          />
        )}
        <h2 className="font-garamond text-[22px] leading-7 text-text-neutral-strong">
          {title}
        </h2>
        {description ? (
          <p className="max-w-[350px] font-geist text-sm leading-5 text-pretty text-text-neutral-weak">{description}</p>
        ) : null}
      </div>
      <ul
        aria-label="Suggestions"
        className="w-full overflow-hidden rounded-2xl border border-stroke-neutral-weak bg-fill-neutral-weak text-left"
      >
        {prompts.map((prompt, index) => (
          <li key={prompt} className={index > 0 ? "border-t border-stroke-neutral-weak" : undefined}>
            <button
              type="button"
              onClick={() => onPrompt(prompt)}
              className="group flex min-h-[52px] w-full items-center gap-3 px-4 py-3 text-left font-inter text-[15px] leading-[22px] text-text-neutral-strong transition-colors duration-150 hover:bg-fill-neutral-weaker focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-stroke-neutral-strong motion-reduce:transition-none"
            >
              <span className="min-w-0 flex-1">{prompt}</span>
              <ArrowUpRight
                aria-hidden
                className="size-[18px] shrink-0 text-text-neutral-weak transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
                strokeWidth={1.8}
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
