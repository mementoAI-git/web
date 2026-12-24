import { classifyConversationFile, type ConversationPreviewFile } from "@/pages/dashboard/chat/conversation/conversation-assets";

/** The name of the page a Swift recording returns to, for its back button. */
export function backLabel(pathname: string): string {
  if (pathname === "/" || pathname.startsWith("/overview")) return "Home";
  // A story's own address returns to wherever it was opened from.
  if (/^\/stories\/[^/]+/.test(pathname)) return "Back";
  if (pathname.startsWith("/stories")) return "Stories";
  if (pathname.startsWith("/explore") || pathname.startsWith("/chat/reply/")) return "Topics";
  if (pathname.startsWith("/chat")) return "Chat";
  if (pathname.startsWith("/people")) return "People";
  if (pathname.startsWith("/insights")) return "Insights";
  if (pathname.startsWith("/settings")) return "Settings";
  return "Back";
}

/** True when a file preview opens on a recording, which Swift shows as a page in its frame. */
export function opensAsRecording(props: unknown): boolean {
  const data = props as { files?: ConversationPreviewFile[]; startIndex?: number } | undefined;
  const files = data?.files ?? [];
  const file = files[Math.max(0, Math.min(data?.startIndex ?? 0, files.length - 1))];
  return Boolean(file) && classifyConversationFile(file) === "audio";
}
