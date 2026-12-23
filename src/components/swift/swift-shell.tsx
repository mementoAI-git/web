import "./swift.css";
import type { ReactNode } from "react";
import useSWR from "swr";
import endpoint from "@/api/endpoint";
import { useModal } from "@/hooks/use-modal";
import { useStore } from "@/hooks/use-store";
import { useVoiceSession } from "@/contexts/voice-session";
import { cn } from "@/utility";
import { SwiftTopBar } from "./swift-top-bar";
import { SwiftDock } from "./swift-dock";
import { useSwiftRecorder } from "./use-swift-recorder";

/**
 * The Swift frame: the sky behind, the streak and profile top right, the page, and the pop-out dock
 * at the foot of every page. Talk and Record open as floating windows that stay put between pages.
 */
export function SwiftShell({
  banners,
  children,
  aside,
  /** The page scrolls itself (Chat, Insights and so on), so the frame keeps the dock's room clear instead. */
  pageScrollsItself = false,
  /** Pages that hide the top bar, such as a story read full screen on a phone. */
  hideTopBar = false,
  topBarTitle,
  /** A smaller dock of just the four places, set lower, for pages with their own bar at the foot, such as Chat's composer. */
  compactDock = false,
}: {
  banners?: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
  pageScrollsItself?: boolean;
  hideTopBar?: boolean;
  /** The page's name in the top bar, and whether it is the page's main heading. */
  topBarTitle?: { text: string; heading: boolean };
  compactDock?: boolean;
}) {
  const { open } = useModal();
  const { user } = useStore();
  const voice = useVoiceSession();
  const { data: profile } = useSWR(endpoint.profile);
  const recorder = useSwiftRecorder();

  const talk = () => {
    // One call at a time; while one is on, its window is already showing.
    if (!voice || voice.active) return;
    voice.start({
      memoryId: profile?.data?.primary_conversation_id ?? user?.primary_conversation_id ?? null,
    });
  };

  return (
    <div
      data-dock={compactDock ? "compact" : undefined}
      className="swift-shell relative flex min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      {banners}
      {hideTopBar ? null : <SwiftTopBar className="relative z-[45] shrink-0" title={topBarTitle?.text} heading={topBarTitle?.heading} />}
      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        <main
          className={cn(
            "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
            pageScrollsItself && "pb-[var(--swift-dock-clearance)]",
          )}
        >
          <div
            className={cn(
              "hide-scrollbar h-full min-h-0 w-full flex-1",
              pageScrollsItself ? "overflow-hidden" : "swift-page-scroll overflow-y-auto",
            )}
          >
            {children}
          </div>
        </main>
        {aside}
      </div>
      <div aria-hidden className="swift-dock-veil pointer-events-none fixed inset-x-0 bottom-0 z-[45]" />
      <div className="pointer-events-none fixed inset-x-0 bottom-[var(--swift-dock-offset)] z-[46] flex justify-center px-2">
        <SwiftDock
          onWrite={() => open("create-memory")}
          onRecord={recorder.start}
          onTalk={talk}
          talking={Boolean(voice?.active)}
          placesOnly={compactDock}
        />
      </div>
      {recorder.recorder}
    </div>
  );
}
