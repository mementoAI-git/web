import { useEffect, useRef, type KeyboardEvent } from "react";
import { EnrichmentSummary } from "@/components/modal/chat-settings/enrichment-summary";
import { SpokenRepliesSetting } from "@/components/modal/chat-settings/chat-preferences-panel";
import { RecordConversationsSetting } from "@/components/Chatinput/record-conversations-setting";
import Voices from "@/components/modal/chat-settings/voices";
import BackgroundMusic from "@/components/modal/chat-settings/background-music";
import type { ConversationFilesRequest } from "@/pages/dashboard/chat/conversation/conversation-assets";

/**
 * Swift's Chat settings: a column that slides in on the right of the page, under the streak and
 * profile, in the room beside the chat. The chat itself doesn't move.
 */
export function SwiftChatSettings({
  isOpen,
  onClose,
  width,
  enrichmentScore,
  onOpenConversationFiles,
  conversationFileCount,
}: {
  isOpen: boolean;
  onClose: () => void;
  /** As wide as the room beside the chat allows. */
  width: number;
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
      style={{ width }}
      className="swift-chat-panel absolute bottom-0 right-6 top-[84px] z-[9] flex min-h-0 flex-col"
    >
      <div className="swift-chat-settings-scroll hide-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pb-2 pt-5 font-rounded">
        <EnrichmentSummary
          swift
          score={enrichmentScore}
          onOpenFiles={onOpenConversationFiles}
          fileCount={conversationFileCount}
        />
        <section aria-label="Your Memento's voice" className="swift-card swift-card-rows flex flex-col !px-4 !py-1 [&>*]:py-4">
          <Voices swift />
          <SpokenRepliesSetting swift />
          <RecordConversationsSetting swift />
        </section>
        <BackgroundMusic swift />
      </div>
    </aside>
  );
}
