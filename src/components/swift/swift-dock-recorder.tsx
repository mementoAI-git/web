import { Check, Play, X } from "lucide-react";
import type { VoiceCapturePhase } from "@/hooks/use-voice-capture";
import { VoiceRecorderWaveform } from "@/components/recorder/voice-recorder";
import { cn } from "@/utility";

export type DockRecording = {
  phase: VoiceCapturePhase;
  seconds: number;
  levels: number[];
  silent?: boolean;
  onCancel: () => void;
  onDone: () => void;
  onTogglePause: () => void;
};

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function PauseIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" className="size-5">
      <path d="M8 5v14M16 5v14" />
    </svg>
  );
}

const round =
  "swift-dock-round flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--swift-dock-round)] text-[var(--swift-dock-ink)] transition-[transform,background-color] duration-150 hover:bg-[var(--swift-dock-round-hover)] active:scale-[0.94] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong disabled:cursor-default disabled:opacity-40 sm:size-12";

/**
 * The dock while recording, like a call or a voice memo running on iPhone: cancel, a red dot and
 * the time, the live waveform, then pause and Done. The places step aside until it finishes.
 */
export function SwiftDockRecorder({ phase, seconds, levels, silent, onCancel, onDone, onTogglePause }: DockRecording) {
  const capturing = phase === "recording" || phase === "paused";
  const paused = phase === "paused";
  const status = phase === "starting" ? "Starting…" : phase === "saving" ? "Saving…" : null;

  return (
    <div
      role="group"
      aria-label="Recording"
      data-testid="swift-dock-recorder"
      className="swift-dock swift-dock-recording pointer-events-auto relative flex w-[min(460px,calc(100vw-16px))] items-center gap-2 rounded-full px-2 sm:gap-3"
    >
      {capturing && silent ? (
        <p role="status" className="swift-dock-recording-hint absolute inset-x-4 bottom-full mb-2 text-center font-rounded text-[13px] text-[var(--swift-text-secondary)]">
          No sound yet. Check your microphone isn’t muted.
        </p>
      ) : null}
      <button type="button" aria-label="Cancel recording" title="Cancel" onClick={onCancel} className={round}>
        <X className="size-5" strokeWidth={2} aria-hidden />
      </button>
      <p role="status" className="flex shrink-0 items-center gap-2 font-rounded text-[15px] font-semibold tabular-nums text-[var(--swift-dock-ink)]">
        {status ? (
          <span className="t-shimmer" data-text={status}>{status}</span>
        ) : (
          <>
            <span
              aria-hidden
              className={cn("size-2.5 rounded-full", paused ? "bg-[var(--swift-dock-ink)] opacity-40" : "swift-dock-recording-dot bg-[#ff3b30]")}
            />
            <span aria-label={paused ? `Paused at ${formatTime(seconds)}` : `Recording, ${formatTime(seconds)}`}>{formatTime(seconds)}</span>
          </>
        )}
      </p>
      <div className="min-w-0 flex-1 text-[var(--swift-dock-ink)]" style={{ maskImage: "linear-gradient(to right, transparent, black 30%)" }}>
        <VoiceRecorderWaveform levels={levels} flat={!capturing || paused} maxHeight={28} className="swift-dock-wave h-8 gap-[3px]" />
      </div>
      <button
        type="button"
        aria-label={paused ? "Resume recording" : "Pause recording"}
        title={paused ? "Resume" : "Pause"}
        aria-pressed={paused}
        disabled={!capturing}
        onClick={onTogglePause}
        className={round}
      >
        {paused ? <Play className="size-5" fill="currentColor" strokeWidth={1.5} aria-hidden /> : <PauseIcon />}
      </button>
      <button
        type="button"
        disabled={!capturing}
        onClick={onDone}
        className="flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--color-v3-brand-strong,#fd661a)] px-4 font-rounded text-base font-semibold text-white transition-transform duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stroke-neutral-strong disabled:cursor-default disabled:opacity-50 sm:h-12 sm:px-5"
      >
        <Check className="size-5" strokeWidth={2.4} aria-hidden />
        Done
      </button>
    </div>
  );
}
