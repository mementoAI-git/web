import globeIcon from "@/assets/icon/sidebar/globe.svg";
import cardFileBoxIcon from "@/assets/icon/sidebar/card-file-box.svg";
import gearIcon from "@/assets/icon/sidebar/gear.svg";
import linkIcon from "@/assets/icon/sidebar/link.svg";
import lightBulbIcon from "@/assets/icon/sidebar/light-bulb.svg";
import upArrowIcon from "@/assets/icon/sidebar/up-arrow.svg";
import type { ReactNode } from "react";
import { useEmojiSidebarIcons } from "@/hooks/use-sidebar-icons";

/** The emoji icons the sidebar first launched with, by item. Pictures where a system emoji looked off. */
const sidebarEmojis: Record<string, { emoji: string } | { src: string }> = {
  Overview: { src: globeIcon },
  Chat: { emoji: "💬" },
  "My Stories": { src: cardFileBoxIcon },
  Topics: { emoji: "🧭" },
  Insights: { src: lightBulbIcon },
  Settings: { src: gearIcon },
  "Invite friends": { src: linkIcon },
  // A raised hand: something to say, or something to ask.
  Feedback: { emoji: "🙋" },
  "Upgrade plan": { src: upArrowIcon },
};

/** The item's emoji when those are picked in Settings, otherwise its line icon. */
export function SidebarIcon({ title, lineIcon }: { title: string; lineIcon: ReactNode }) {
  const emojiPicked = useEmojiSidebarIcons();
  const icon = sidebarEmojis[title];
  if (!emojiPicked || !icon) return <>{lineIcon}</>;
  return "emoji" in icon ? (
    <span aria-hidden data-nav-emoji="" className="select-none text-[19px] leading-none">{icon.emoji}</span>
  ) : (
    <img src={icon.src} alt="" aria-hidden data-nav-emoji="" className="size-5 shrink-0 object-contain" />
  );
}
