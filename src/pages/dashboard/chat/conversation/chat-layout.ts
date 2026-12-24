/**
 * The personal and connection conversations, and topic and reflection replies, share one column:
 * 600px of content (632px with the 16px insets), the same in every layout.
 */
export const CHAT_CONTENT_LAYOUT =
  "mx-auto flex w-full min-w-0 max-w-[632px] flex-1 flex-col";
/** Narrows the messages and composer beside the inline Chat settings column, which starts at 1200px. */
export const CHAT_WIDTH_WITH_SETTINGS_OPEN =
  "min-[1200px]:max-w-[min(632px,calc(100%-48px))]";
export const CHAT_CONTENT_INSET = "px-3 pt-6 sm:px-4 sm:pt-12";
export const CHAT_COMPOSER_LAYOUT =
  "mx-auto w-full min-w-0 max-w-[632px] sm:px-4";
export const CHAT_COMPOSER_FOOTER =
  "chat-composer-footer sticky bottom-0 z-[4] shrink-0 bg-background pb-[calc(max(0.5rem,env(safe-area-inset-bottom))_+_12px)]";
export const CHAT_SCROLL_LAYOUT =
  "chat-conversation-scroll hide-scrollbar flex h-full min-h-0 w-full min-w-0 flex-col overflow-y-auto overscroll-y-contain";
