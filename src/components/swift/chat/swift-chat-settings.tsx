import { useEffect, useRef, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EnrichmentSummary } from "@/components/modal/chat-settings/enrichment-summary";
import { SpokenRepliesSetting } from "@/components/modal/chat-settings/chat-preferences-panel";
import { RecordConversationsSetting } from "@/components/Chatinput/record-conversations-setting";
import Voices from "@/components/modal/chat-settings/voices";
import BackgroundMusic from "@/components/modal/chat-settings/background-music";
import type { ConversationFilesRequest } from "@/pages/dashboard/chat/conversation/conversation-assets";
import { SWIFT_CHAT_SETTINGS_GAP, SWIFT_CHAT_SETTINGS_WIDTH } from "./swift-chat-layout";

/** One calm move for the column and what's in it: quick to start, soft to land. */
const ease = [0.32, 0.72, 0, 1] as const;

/**
 * Swift's Chat settings: a column that slides out beside the conversation, under the streak and
 * profile, so the chat stays readable and usable while it's open.
 */
export function SwiftChatSettings({
  isOpen,
  onClose,
  enrichmentScore,
  onOpenConversationFiles,
  conversationFileCount,
}: {
  isOpen: boolean;
  onClose: () => void;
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
  const move = reduceMotion ? { duration: 0 } : { duration: 0.42, ease };

  return (
    <AnimatePresence initial={false}>
      {isOpen ? (
        <motion.aside
          ref={panelRef}
          aria-label="Chat settings"
          data-testid="swift-chat-settings"
          initial={{ width: 0, marginLeft: 0 }}
          animate={{ width: SWIFT_CHAT_SETTINGS_WIDTH, marginLeft: SWIFT_CHAT_SETTINGS_GAP }}
          exit={{ width: 0, marginLeft: 0 }}
          transition={move}
          onKeyDown={onKeyDown}
          className="relative h-full min-h-0 shrink-0 overflow-hidden"
        >
          {/* A fixed width, so the cards slide in whole rather than reflow as the column opens. */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.36, ease, delay: 0.06 }}
            className="flex h-full min-h-0 flex-col"
            style={{ width: SWIFT_CHAT_SETTINGS_WIDTH }}
          >
            {/* Level with the streak and profile, which stay where they are. */}
            <h2 className="flex h-12 shrink-0 items-center pt-[54px] font-garamond text-[32px] font-medium leading-[40px] text-[var(--swift-text)] [box-sizing:content-box]">
              Chat settings
            </h2>
            <div className="swift-chat-settings-scroll hide-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pb-6 pt-6 font-rounded">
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
          </motion.div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
