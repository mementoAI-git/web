import { ArrowUpRight, ChevronRight, MessageCircleQuestion } from "lucide-react";
import { DiscordMark, FacebookMark, LinkedInMark, XMark } from "@/components/brand-marks";
import { useModal } from "@/hooks/use-modal";
import { DISCORD_URL, FACEBOOK_URL, LINKEDIN_URL, X_URL } from "@/utility/community-links";

const rowClass = "settings-tray-row font-inter text-[15px] font-medium text-text-neutral-strong";
const outIcon = <ArrowUpRight className="size-4 shrink-0 text-icon-neutral-weak" strokeWidth={2} aria-hidden />;

/** Where to find Memento outside the app, and how to reach the team. */
export function SettingsCommunity() {
  const { open } = useModal();
  return (
    <>
      <div className="page-rise settings-tray">
        <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className={rowClass}>
          <DiscordMark className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">Discord</span>
          {outIcon}
        </a>
        <a href={X_URL} target="_blank" rel="noopener noreferrer" className={rowClass}>
          <XMark className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">X</span>
          {outIcon}
        </a>
        <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className={rowClass}>
          <LinkedInMark className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">LinkedIn</span>
          {outIcon}
        </a>
        <a href={FACEBOOK_URL} target="_blank" rel="noopener noreferrer" className={rowClass}>
          <FacebookMark className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate">Facebook</span>
          {outIcon}
        </a>
      </div>
      <div className="page-rise settings-tray">
        <button type="button" className={rowClass} onClick={() => open?.("contact-us")}>
          <MessageCircleQuestion className="size-5 shrink-0" strokeWidth={1.75} aria-hidden />
          <span className="min-w-0 flex-1 truncate text-left">Contact us</span>
          <ChevronRight className="size-5 shrink-0 text-icon-neutral-weak" strokeWidth={1.75} aria-hidden />
        </button>
      </div>
    </>
  );
}
