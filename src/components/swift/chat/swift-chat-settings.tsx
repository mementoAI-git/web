import { useEffect, useRef, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EnrichmentSummary } from "@/components/modal/chat-settings/enrichment-summary";
import { SpokenRepliesSetting } from "@/components/modal/chat-settings/chat-preferences-panel";
import { RecordConversationsSetting } from "@/components/Chatinput/record-conversations-setting";
import Voices from "@/components/modal/chat-settings/voices";
import BackgroundMusic from "@/components/modal/chat-settings/background-music";
import type { ConversationFilesRequest } from "@/pages/dashboard/chat/conversation/conversation-assets";

/** One calm move for the column and what's in it: quick to start, soft to land. */
const ease = [0.32, 0.72, 0, 1] as const;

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
  const reduceMotion = useReducedMotion();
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
    <AnimatePresence initial={false}>
      {isOpen ? (
        <motion.aside
          ref={panelRef}
          aria-label="Chat settings"
          data-testid="swift-chat-settings"
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 28 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.32, ease }}
          onKeyDown={onKeyDown}
          style={{ width }}
          className="absolute bottom-0 right-6 top-[84px] z-[9] flex min-h-0 flex-col"
        >
          <div className="swift-chat-settings-scroll hide-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pb-6 pt-5 font-rounded">
            <EnrichmentSummary
              swift
              score={enrichmentScore}
              onOpenFiles={onOpenConversationFiles}
              fileCount={conversationFileCount}
            />
            <section aria-label="Your Memento's voice" className="swift-card swift-card-rows flex flex-col !py-1 [&>*]:py-4">
              <SpokenRepliesSetting swift />
              <RecordConversationsSetting swift />
              <Voices swift />
            </section>
            <div className="mt-3">
              <BackgroundMusic swift />
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
