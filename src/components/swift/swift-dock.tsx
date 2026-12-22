import { Link, useLocation } from "react-router-dom";
import { Mic, PenLine, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { isActiveLink } from "@/pages/dashboard/component/navigation";
import { cn } from "@/utility";
import globeArt from "@/assets/icon/sidebar/globe.svg";
import storiesArt from "@/assets/icon/sidebar/card-file-box.svg";
import chatArt from "./art/chat.svg";
import compassArt from "./art/compass.svg";

/** The four places, drawn as illustrations whose top half rises above the bar. */
const places = [
  { title: "Overview", link: "/overview", art: globeArt },
  { title: "Chat", link: "/chat", art: chatArt },
  { title: "Stories", link: "/stories", art: storiesArt },
  { title: "Topics", link: "/explore", art: compassArt },
];

const actionClass =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-neutral-strong transition-[transform,background-color] duration-150 hover:bg-fill-neutral-weak active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong sm:size-12";

function DockAction({ label, onClick, className, pressed, children }: {
  label: string;
  onClick: () => void;
  className?: string;
  pressed?: boolean;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick} className={cn(actionClass, className)}>
      {children}
    </button>
  );
}

/**
 * Swift's dock, bottom centre on every page: Overview, Chat, Stories and Topics, a divider,
 * then Write, Record and Talk. Talk is always green.
 */
export function SwiftDock({ onWrite, onRecord, onTalk, talking = false }: {
  onWrite: () => void;
  onRecord: () => void;
  onTalk: () => void;
  /** A call is on; its floating window is already showing. */
  talking?: boolean;
}) {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Main"
      className="swift-dock pointer-events-auto flex max-w-[calc(100vw-16px)] items-center gap-0.5 rounded-[26px] px-2 sm:gap-1 sm:rounded-[28px] sm:px-3"
    >
      {places.map(({ title, link, art }) => {
        const active = isActiveLink(pathname, link);
        return (
          <Link
            key={link}
            to={link}
            aria-current={active ? "page" : undefined}
            className="swift-dock-link group relative flex w-[50px] shrink-0 flex-col items-center gap-0.5 rounded-2xl pb-1.5 no-underline outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong sm:w-[68px]"
          >
            <img src={art} alt="" aria-hidden draggable={false} className="swift-dock-art object-contain" />
            <span
              className={cn(
                "font-rounded text-[11px] font-medium leading-none sm:text-xs",
                active ? "text-text-neutral-strong" : "text-text-neutral-weak",
              )}
            >
              {title}
            </span>
            {/* A dot under the current page. */}
            <span
              aria-hidden
              className={cn(
                "absolute -bottom-0.5 size-1 rounded-full bg-text-neutral-strong transition-opacity",
                active ? "opacity-100" : "opacity-0",
              )}
            />
          </Link>
        );
      })}
      <span aria-hidden className="mx-1 h-8 w-px shrink-0 bg-stroke-neutral-weak sm:mx-2" />
      <DockAction label="Write a story" onClick={onWrite}>
        <PenLine className="size-5" strokeWidth={1.9} aria-hidden />
      </DockAction>
      <DockAction label="Record" onClick={onRecord}>
        <Mic className="size-5" strokeWidth={1.9} aria-hidden />
      </DockAction>
      <DockAction
        label="Talk to your Memento"
        pressed={talking}
        onClick={onTalk}
        className="ml-0.5 bg-[#20C660] text-white shadow-[0_6px_16px_-6px_rgba(32,198,96,0.8)] hover:bg-[#1cb557]"
      >
        <Phone className="size-5" strokeWidth={2} fill="currentColor" aria-hidden />
      </DockAction>
    </nav>
  );
}
