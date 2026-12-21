import type { ReactNode } from "react";
import { PlaySolidIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { formatRecordingClock } from "./recording-clock";
import { STORY_CARD_BORDER } from "./grid-helpers";

/** Designer waveform for recording cards: bar heights in px, centred on one line. */
const RECORDING_WAVEFORM = [12.99, 12.99, 20.41, 24.12, 20.41, 31.54, 20.41, 12.99, 24.12, 20.41, 8.04];
const BAR_WIDTH = 2.17;
const BAR_PITCH = 5.79;
const WAVE_HEIGHT = 32;
const WAVE_WIDTH = BAR_PITCH * (RECORDING_WAVEFORM.length - 1) + BAR_WIDTH;

function Waveform({ className, scale = 1 }: { className?: string; scale?: number }) {
  return (
    <svg
      aria-hidden
      className={className}
      width={WAVE_WIDTH * scale}
      height={WAVE_HEIGHT * scale}
      viewBox={`0 0 ${WAVE_WIDTH} ${WAVE_HEIGHT}`}
    >
      {RECORDING_WAVEFORM.map((height, index) => (
        <rect
          key={index}
          x={index * BAR_PITCH}
          y={(WAVE_HEIGHT - height) / 2}
          width={BAR_WIDTH}
          height={height}
          rx={BAR_WIDTH / 2}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

/**
 * A recording inside a story card, like a voice memo: play, the waveform, the length.
 * The card around it carries the title, so the recording takes one compact row.
 */
export function RecordingStrip({ duration, className }: { duration?: number; className?: string }) {
  return (
    <div
      data-slot="recording-strip"
      className={cn("flex w-fit items-center gap-3 rounded-full bg-v3-stroke-weak py-1.5 pl-1.5 pr-3.5", className)}
    >
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-fill-tab-active text-text-tab-active">
        <PlaySolidIcon aria-hidden className="ml-px size-3" />
      </span>
      <Waveform className="text-icon-neutral-weak" scale={0.75} />
      <span className="font-inter text-xs font-medium tabular-nums text-text-neutral-weak">
        {formatRecordingClock(duration)}
      </span>
    </div>
  );
}

/** Recording story card: weaker fill, a soft waveform in each theme's weak icon colour, time in a chip. */
export function RecordingCard({ duration, className, children }: {
  duration?: number;
  className?: string;
  /** Overlays such as the processing badge and media counter. */
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative flex aspect-[174.5/237] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-xl bg-v3-fill-weaker transition-[filter] duration-150 motion-reduce:transition-none group-hover/card:brightness-[0.97]",
        STORY_CARD_BORDER,
        className,
      )}
    >
      {children}
      <Waveform className="relative text-icon-neutral-weak" />
      <span className="relative flex h-[22px] min-w-[58px] items-center justify-center rounded-full bg-v3-stroke-weak px-2 font-inter text-[11px] font-medium leading-4 tabular-nums text-v3-text-strong">
        {formatRecordingClock(duration)}
      </span>
    </div>
  );
}
