import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { EnrichmentSummary } from "@/components/modal/chat-settings/enrichment-summary";
import { SpokenRepliesSetting } from "@/components/modal/chat-settings/chat-preferences-panel";
import { RecordConversationsSetting } from "@/components/Chatinput/record-conversations-setting";
import Voices from "@/components/modal/chat-settings/voices";
import BackgroundMusic from "@/components/modal/chat-settings/background-music";
import type { SwiftChatPanelPlace } from "./swift-chat-layout";
import type { ConversationFilesRequest } from "@/pages/dashboard/chat/conversation/conversation-assets";

/** iOS Settings' group header: small, muted, set in from the card's edge. */
export const groupHeader = "px-4 font-rounded text-[13px] font-medium leading-[18px] text-[var(--swift-text-secondary)]";

/**
 * Swift's Chat settings: a column that slides in on the right of the page, under the streak and
 * profile, in the room beside the chat. The chat itself doesn't move.
 */
export function SwiftChatSettings({
  isOpen,
  onClose,
  place,
  enrichmentScore,
  onOpenConversationFiles,
  conversationFileCount,
}: {
  isOpen: boolean;
  onClose: () => void;
  /** As wide as the room beside the chat allows, under the top bar at the page's right margin. */
  place: SwiftChatPanelPlace;
  enrichmentScore?: number;
  onOpenConversationFiles?: (request: ConversationFilesRequest) => void;
  conversationFileCount?: number;
}) {
  const panelRef = useRef<HTMLElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(isOpen);

  useEffect(() => {
    if (wasOpen.current === isOpen) return;
    wasOpen.current = isOpen;
    if (isOpen) {
      triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    } else if (panelRef.current?.contains(document.activeElement) && triggerRef.current?.isConnected) {
      triggerRef.current.focus({ preventScroll: true });
    }
  }, [isOpen]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented) onClose();
  };

  return (
    // Always in the page, so it can glide both ways; out of reach while it's closed.
    <aside
      ref={panelRef}
      aria-label="Chat settings"
      aria-hidden={!isOpen}
      inert={!isOpen}
      data-testid="swift-chat-settings"
      data-open={isOpen}
      onKeyDown={onKeyDown}
      // Fixed to the window so it runs to the bottom of the screen beside the dock, rather than
      // stopping at the dock's line and cutting off what's below.
      style={{ width: place.width, top: place.top, right: place.right }}
      className="swift-chat-panel fixed bottom-0 z-[44] flex min-h-0 flex-col"
    >
      <div className="swift-chat-settings-scroll hide-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain pb-[max(16px,env(safe-area-inset-bottom))] pt-4 font-rounded">
        <EnrichmentSummary
          swift
          score={enrichmentScore}
          onOpenFiles={onOpenConversationFiles}
          fileCount={conversationFileCount}
        />
        {/* Each group under a quiet header, as in iOS Settings; the cards arrive one after another. */}
        <section aria-labelledby="swift-chat-voice-label" data-stagger style={{ "--i": 2 } as CSSProperties} className="mt-3 flex flex-col gap-2">
          <h2 id="swift-chat-voice-label" className={groupHeader}>Voice</h2>
          <div className="swift-card swift-card-rows flex flex-col !px-4 !py-0.5 [&>*]:py-3">
            <Voices swift />
            <SpokenRepliesSetting swift />
            <RecordConversationsSetting swift />
          </div>
        </section>
        <div data-stagger style={{ "--i": 3 } as CSSProperties} className="mt-3">
          <BackgroundMusic swift />
        </div>
      </div>
    </aside>
  );
}
