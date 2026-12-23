import { Link, useLocation } from "react-router-dom";
import { Mic, PenLine, Phone } from "lucide-react";
import { useState, type ReactNode } from "react";
import { isActiveLink } from "@/pages/dashboard/component/navigation";
import { cn } from "@/utility";
import { DockArt, type DockPlace } from "./dock-art";

/** The four places, drawn as illustrations whose top rises above the bar. */
const places: { title: string; link: string; place: DockPlace }[] = [
  { title: "Overview", link: "/overview", place: "overview" },
  { title: "Chat", link: "/chat", place: "chat" },
  { title: "Stories", link: "/stories", place: "stories" },
  { title: "Topics", link: "/explore", place: "topics" },
];

const roundClass =
  "swift-dock-round flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#0a0a0a] transition-[transform,background-color] duration-150 active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong sm:size-12";

function DockButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn(roundClass, "bg-[rgba(10,10,10,0.07)] hover:bg-[rgba(10,10,10,0.11)]")}
    >
      {children}
    </button>
  );
}

/**
 * Swift's dock, bottom centre on every page: Overview, Chat, Stories and Topics, a divider,
 * then Write, Record and Talk. Talk is always green.
 */
export function SwiftDock({ onWrite, onRecord, onTalk, talking = false, placesOnly = false }: {
  onWrite: () => void;
  onRecord: () => void;
  onTalk: () => void;
  /** A call is on; its floating window is already showing. */
  talking?: boolean;
  /** Only the four places, for a page whose own bar already writes, records and calls, such as Chat. */
  placesOnly?: boolean;
}) {
  const { pathname } = useLocation();
  /** The place just pressed, which bounces once. */
  const [pressed, setPressed] = useState<DockPlace | null>(null);

  return (
    <nav
      aria-label="Main"
      className="swift-dock pointer-events-auto flex max-w-[calc(100vw-16px)] items-center rounded-[26px] px-2 sm:pl-[23px] sm:pr-[15px]"
    >
      <div className="flex items-end gap-0.5 sm:gap-[26px]">
        {places.map(({ title, link, place }) => {
          const active = isActiveLink(pathname, link);
          return (
            <Link
              key={link}
              to={link}
              aria-current={active ? "page" : undefined}
              title={title}
              onClick={() => setPressed(place)}
              onAnimationEnd={() => setPressed(null)}
              data-pressed={pressed === place ? "" : undefined}
              className="swift-dock-link relative flex w-[46px] shrink-0 flex-col items-center rounded-2xl no-underline outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong sm:w-[54px]"
            >
              <DockArt place={place} className="swift-dock-art block [&>svg]:size-full" />
              <span
                className={cn(
                  "swift-dock-label mt-0.5 font-rounded text-[11px] leading-[13px] tracking-[-0.005em]",
                  active ? "font-semibold text-[#0a0a0a]" : "font-medium text-[#383838]",
                )}
              >
                {title}
              </span>
              {/* A dot under the current page. */}
              <span aria-hidden className={cn("mt-[3px] size-[3px] rounded-full bg-[#0a0a0a]", !active && "opacity-0")} />
            </Link>
          );
        })}
      </div>
      {placesOnly ? null : (
        <>
          <span aria-hidden className="mx-1.5 h-8 w-px shrink-0 bg-[rgba(10,10,10,0.1)] sm:ml-[25px] sm:mr-[10px]" />
          <div className="flex items-center gap-1 sm:gap-0.5">
            <DockButton label="Write a story" onClick={onWrite}>
              <PenLine className="size-5" strokeWidth={1.75} aria-hidden />
            </DockButton>
            <DockButton label="Record" onClick={onRecord}>
              <Mic className="size-5" strokeWidth={1.75} aria-hidden />
            </DockButton>
            <button
              type="button"
              aria-label="Talk to your Memento"
              aria-pressed={talking}
              onClick={onTalk}
              className="swift-dock-round swift-dock-talk flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#20C660] px-3 font-rounded text-base font-semibold text-[#0a0a0a] transition-[transform,background-color] duration-150 hover:bg-[#1db856] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong sm:ml-0.5 sm:h-12 sm:px-4"
            >
              <Phone className="size-5" strokeWidth={1.75} aria-hidden />
              <span className="max-sm:sr-only">Talk</span>
            </button>
          </div>
        </>
      )}
    </nav>
  );
}
