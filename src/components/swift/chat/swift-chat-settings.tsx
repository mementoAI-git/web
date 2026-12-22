import { useEffect, useRef, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EnrichmentSummary } from "@/components/modal/chat-settings/enrichment-summary";
import { SpokenRepliesSetting } from "@/components/modal/chat-settings/chat-preferences-panel";
import { RecordConversationsSetting } from "@/components/Chatinput/record-conversations-setting";
import Voices from "@/components/modal/chat-settings/voices";
import BackgroundMusic from "@/components/modal/chat-settings/background-music";
import type { ConversationFilesRequest } from "@/pages/dashboard/chat/conversation/conversation-assets";
import { SwiftAccountControls } from "../swift-top-bar";
import { SWIFT_CHAT_SETTINGS_WIDTH } from "./swift-chat-layout";

/**
 * Swift's Chat settings: a column that slides out beside the conversation, with the streak and
 * profile above it, so the chat stays readable and usable while it's open.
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

  return (
    <AnimatePresence initial={false}>
      {isOpen ? (
        <motion.aside
          ref={panelRef}
          aria-label="Chat settings"
          data-testid="swift-chat-settings"
          initial={{ width: 0, marginLeft: 0, opacity: 0 }}
          animate={{ width: SWIFT_CHAT_SETTINGS_WIDTH, marginLeft: 32, opacity: 1 }}
          exit={{ width: 0, marginLeft: 0, opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 36, mass: 0.8 }}
          onKeyDown={onKeyDown}
          className="relative h-full min-h-0 shrink-0 overflow-hidden"
        >
          {/* A fixed width, so the controls slide in rather than reflow as the column opens. */}
          <div className="flex h-full min-h-0 flex-col" style={{ width: SWIFT_CHAT_SETTINGS_WIDTH }}>
            <div className="flex shrink-0 items-start justify-between gap-3 pt-10">
              <h2 className="pt-[30px] font-garamond text-[36px] font-medium leading-[40px] text-[var(--swift-text)]">Chat settings</h2>
              <SwiftAccountControls />
            </div>
            <div className="hide-scrollbar mt-6 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain pb-[var(--swift-dock-clearance)] font-rounded">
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
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
