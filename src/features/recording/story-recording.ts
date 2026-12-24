import { classifyConversationFile } from "@/pages/dashboard/chat/conversation/conversation-assets";
import { isVoiceConversationName } from "@/utility/file-label";
import type { IMemory } from "@/utility/interface";

/**
 * The recording a story opens straight to, as on mobile: a story that is just a
 * recording, or a recorded voice conversation (whose body is its transcript).
 * Stories with a photo or video, or written text alongside audio, open as stories.
 */
export function storyRecording(
  memory: Pick<IMemory, "attachments" | "body"> & Partial<Pick<IMemory, "capture_source">>,
) {
  const attachments = memory.attachments ?? [];
  if (attachments.some((a) => ["image", "video"].includes(classifyConversationFile(a))))
    return undefined;
  const audio = attachments.find((a) => classifyConversationFile(a) === "audio");
  if (!audio) return undefined;
  const bodyText = (memory.body ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .trim();
  // Voice mode saves its call with capture_source "voice_call" and a voice-call-<id>.wav clip.
  const isVoiceCall =
    memory.capture_source === "voice_call" || isVoiceConversationName(audio.name);
  return !bodyText || isVoiceCall ? audio : undefined;
}
