import "./swift.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import useSWR from "swr";
import endpoint from "@/api/endpoint";
import { useModal } from "@/hooks/use-modal";
import { useStore } from "@/hooks/use-store";
import { useVoiceSession } from "@/contexts/voice-session";
import { cn } from "@/utility";
import { SwiftTopBar } from "./swift-top-bar";
import { usePhrase } from "@/i18n/phrases";
import { SwiftDock } from "./swift-dock";
import { useSwiftRecorder } from "./use-swift-recorder";
import { SwiftDockRecorder } from "./swift-dock-recorder";
import { setSwiftRecord } from "./swift-record";
import { useDockYield } from "./use-dock-yield";
import { useCanHover } from "./use-can-hover";
import { useSwiftBack } from "./swift-back";
import { SwiftBackChip } from "./swift-top-bar";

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
  /** The page fills the frame edge to edge and scrolls its own parts, keeping clear of the dock itself (Home B). */
  fillsFrame = false,
  /** Pages that hide the top bar, such as a story read full screen on a phone. */
  hideTopBar = false,
  topBarTitle,
  /**
   * Chat has its own bar at the foot: the dock drops Talk, which the composer already has, sits just
   * under it, and shrinks out of the way while the conversation is being scrolled.
   */
  chatDock = false,
  /**
   * Keep the dock small the whole time, growing back only while the pointer is over it or focus is
   * inside it. With a mouse or trackpad it rests on every page anyway; on touch screens, which can't
   * hover, only these pages (Chat, and replies to a reflection or a topic) ask for it.
   */
  dockRests = false,
  /** Pages without the dock (Settings). A page laid over the frame (a recording) hides it too. */
  hideDock = false,
}: {
  banners?: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
  pageScrollsItself?: boolean;
  fillsFrame?: boolean;
  hideTopBar?: boolean;
  /** The page's name in the top bar, and whether it is the page's main heading. */
  topBarTitle?: { text: string; heading: boolean };
  chatDock?: boolean;
  dockRests?: boolean;
  hideDock?: boolean;
}) {
  // A recording laid over the page: back in the top bar, and no dock.
  const back = useSwiftBack();
  const phrase = usePhrase();
  const noDock = hideDock || Boolean(back);
  const showTopBar = !hideTopBar || Boolean(back);
  const { open } = useModal();
  const { user } = useStore();
  const voice = useVoiceSession();
  const { data: profile } = useSWR(endpoint.profile);
  const recorder = useSwiftRecorder();
  const shellRef = useRef<HTMLDivElement>(null);
  // With a mouse the dock rests small and grows when reached for. Touch screens can't hover, so there
  // it stays full size and shrinks only while the page is scrolled, as the iPhone tab bar does.
  const canHover = useCanHover();
  const rests = dockRests || canHover;
  const dockYielding = useDockYield(shellRef, chatDock || !canHover);
  const [dockReached, setDockReached] = useState(false);
  const reachTimer = useRef<number | undefined>(undefined);
  // A pointer only passing over the foot of the screen shouldn't make the dock jump.
  const reach = (next: boolean, delay: number) => {
    window.clearTimeout(reachTimer.current);
    reachTimer.current = window.setTimeout(() => setDockReached(next), delay);
  };
  useEffect(() => () => window.clearTimeout(reachTimer.current), []);
  // While recording, the dock is the recording bar and stays full size.
  const dockSmall = (dockYielding || rests) && !dockReached && !recorder.take;
  const startRecording = recorder.start;
  const startRef = useRef(startRecording);
  useEffect(() => {
    startRef.current = startRecording;
  });
  useEffect(() => {
    setSwiftRecord(() => startRef.current());
    return () => setSwiftRecord(null);
  }, []);

  const talk = () => {
    // One call at a time; while one is on, its window is already showing.
    if (!voice || voice.active) return;
    voice.start({
      memoryId: profile?.data?.primary_conversation_id ?? user?.primary_conversation_id ?? null,
    });
  };

  return (
    <div
      ref={shellRef}
      data-chat-dock={chatDock ? "" : undefined}
      data-dock-min={dockSmall ? "" : undefined}
      data-dock-rests={rests && !noDock ? "" : undefined}
      className="swift-shell relative flex min-h-0 w-full flex-1 flex-col overflow-hidden"
    >
      {banners}
      {showTopBar ? (
        <SwiftTopBar
          className="relative z-[45] shrink-0"
          title={topBarTitle && phrase(topBarTitle.text)}
          heading={topBarTitle?.heading}
          lead={back ? <SwiftBackChip label={back.label} onBack={back.onBack} /> : undefined}
        />
      ) : null}
      <div className="flex min-h-0 w-full flex-1 overflow-hidden">
        <main
          data-swift-main=""
          className={cn(
            "relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
            // Pages scroll softly out under the top bar instead of being cut off at its edge.
            showTopBar && "swift-under-bar-fade",
            // Content passes under the dock, fading a little on the way.
            !noDock && !pageScrollsItself && !fillsFrame && "swift-under-dock-fade",
            !noDock && pageScrollsItself && !fillsFrame && "pb-[var(--swift-dock-clearance)]",
            noDock && "swift-no-dock",
          )}
        >
          <div
            className={cn(
              "hide-scrollbar h-full min-h-0 w-full flex-1",
              pageScrollsItself || fillsFrame ? "overflow-hidden" : "swift-page-scroll overflow-y-auto",
            )}
          >
            {children}
          </div>
        </main>
        {aside}
      </div>
      {noDock ? null : <>
      <div aria-hidden className="swift-dock-veil pointer-events-none fixed inset-x-0 bottom-0 z-[45]" />
      <div
        className="swift-dock-slot pointer-events-none fixed inset-x-0 bottom-[var(--swift-dock-offset)] z-[46] flex justify-center px-2"
        onPointerEnter={(event) => event.pointerType === "mouse" && reach(true, 120)}
        onPointerLeave={() => reach(false, 200)}
        onFocus={() => reach(true, 0)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) reach(false, 0);
        }}
      >
        {recorder.take ? (
          <SwiftDockRecorder {...recorder.take} />
        ) : (
          <SwiftDock
            onWrite={() => open("create-memory")}
            onRecord={recorder.start}
            onTalk={talk}
            talking={Boolean(voice?.active)}
            hideTalk={chatDock}
          />
        )}
      </div>
      </>}
      {noDock ? recorder.floating : null}
    </div>
  );
}
