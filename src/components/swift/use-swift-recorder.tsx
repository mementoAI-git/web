import { useEffect, useRef } from "react";
import { toast } from "sonner";
import useSWRMutation from "swr/mutation";
import { mutate } from "swr";
import endpoint from "@/api/endpoint";
import { postFetcher } from "@/api/fetcher";
import useFileUpload from "@/hooks/use-file-upload";
import { useVoiceCapture } from "@/hooks/use-voice-capture";
import { useFeatureFlags } from "@/contexts/feature-flags";
import { useStore } from "@/hooks/use-store";
import { recoveredTakeMessage } from "@/features/recording/use-recovered-recording";
import { FloatingVoiceRecorder } from "@/components/recorder/floating-voice-recorder";
import type { DockRecording } from "./swift-dock-recorder";

const MAX_VOICE_BYTES = 15 * 1024 * 1024;

/**
 * Swift's Record: the dock's mic (or Home's) records from any page, and the dock becomes the
 * recording bar while it runs.
 * A finished recording saves itself as a private story the AI names from its transcript.
 * If saving fails the recording stays in memory with a Retry, so it is never thrown away.
 */
export function useSwiftRecorder() {
  const { user } = useStore();
  const userId = user?._id;
  const { canUse } = useFeatureFlags();
  const { handleUpload } = useFileUpload({ retainFailures: true });
  const { trigger: saveThought } = useSWRMutation(endpoint.memoriesQuickCapture, postFetcher);

  async function saveRecording(file: File, duration: number, toastId = `swift-recording:${crypto.randomUUID()}`) {
    toast.loading("Saving your recording…", { id: toastId, duration: Infinity });
    const keep = () =>
      toast.error("Couldn’t save your recording. It’s kept here until you retry.", {
        id: toastId,
        duration: Infinity,
        action: { label: "Retry", onClick: () => void saveRecording(file, duration, toastId) },
      });
    const uploaded = await handleUpload({ id: crypto.randomUUID(), file, progress: 0, duration });
    if (!uploaded) return keep();
    try {
      const result = await saveThought({ attachments: [uploaded._id], visibility: "private", auto_title: true });
      if (!result?.success) throw new Error(result?.message);
      toast.success("Recording saved. We’ll name it once it’s transcribed.", { id: toastId, duration: 4000 });
      void mutate((key) => typeof key === "string" && key.startsWith(endpoint.stories)).catch(() => undefined);
      void mutate((key) => typeof key === "string" && key.startsWith(endpoint.memories)).catch(() => undefined);
      void mutate(endpoint.userStats).catch(() => undefined);
    } catch {
      keep();
    }
  }

  const recording = useVoiceCapture({
    mode: "audio",
    onAudio: (file, duration) => {
      if (!canUse("attachments.audio_upload")) {
        toast.error("Audio uploads are currently disabled.");
        return;
      }
      if (file.size > MAX_VOICE_BYTES) {
        toast.error("That recording is too large. The limit is 15MB.");
        return;
      }
      void saveRecording(file, duration);
    },
    recoveryKey: userId ? `swift:${userId}` : undefined,
  });

  // Errors such as a blocked microphone.
  const reported = useRef("");
  useEffect(() => {
    if (!recording.error) {
      reported.current = "";
      return;
    }
    if (reported.current === recording.error) return;
    reported.current = recording.error;
    toast.error(recording.error, { id: "swift-recording-error" });
  }, [recording.error]);

  // A take left behind when the window closed is offered back.
  const { recovered, saveRecovered, discardRecovered } = recording;
  useEffect(() => {
    if (!recovered) return;
    toast("Not saved yet", {
      id: "swift-recording-recovered",
      description: recoveredTakeMessage(recovered),
      duration: Infinity,
      action: { label: "Save", onClick: saveRecovered },
      cancel: { label: "Discard", onClick: discardRecovered },
    });
  }, [recovered, saveRecovered, discardRecovered]);

  const showing = ["starting", "recording", "paused", "saving"].includes(recording.phase);
  const take: DockRecording | null = showing
    ? {
        phase: recording.phase,
        seconds: recording.seconds,
        levels: recording.levels,
        silent: recording.silent,
        onCancel: recording.cancel,
        onDone: recording.stop,
        onTogglePause: recording.togglePause,
      }
    : null;

  return {
    start: () => {
      if (showing) return;
      void recording.start();
    },
    /** The take in progress, which the dock shows in place of its places. */
    take,
    /** Pages without the dock (Settings, an open recording) show the take in the floating window. */
    floating: take ? <FloatingVoiceRecorder {...take} /> : null,
  };
}
