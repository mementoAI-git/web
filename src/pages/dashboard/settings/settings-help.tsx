import { ArrowUpRight, MessageCircleQuestion, Twitter, UsersRound } from "lucide-react";
import { CONTACT_URL, DISCORD_URL, X_URL } from "@/utility/community-links";

const rowClass = "settings-tray-row font-inter text-[15px] font-medium text-text-neutral-strong";

/** Ways to reach the team and other people using Memento; each opens outside the app. */
export function SettingsHelp() {
  return (
    <div className="page-rise settings-tray">
      <a href={CONTACT_URL} target="_blank" rel="noopener noreferrer" className={rowClass}>
        <MessageCircleQuestion className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="min-w-0 flex-1 truncate">Contact us</span>
        <ArrowUpRight className="size-4 shrink-0 text-icon-neutral-weak" strokeWidth={2} aria-hidden />
      </a>
      <a href={X_URL} target="_blank" rel="noopener noreferrer" className={rowClass}>
        <Twitter className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="min-w-0 flex-1 truncate">Follow us on X</span>
        <ArrowUpRight className="size-4 shrink-0 text-icon-neutral-weak" strokeWidth={2} aria-hidden />
      </a>
      <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className={rowClass}>
        <UsersRound className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
        <span className="min-w-0 flex-1 truncate">Join the community</span>
        <ArrowUpRight className="size-4 shrink-0 text-icon-neutral-weak" strokeWidth={2} aria-hidden />
      </a>
    </div>
  );
}
