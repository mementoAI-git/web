import { useSignedMediaAccess } from "@/features/media/signed-media-access";
import type { IFile } from "@/utility/interface";
import { cn } from "@/utility";

/** Pieces of Swift Home's widget panel that draw media. */

export function SignedPhoto({ file, memoryId, className }: { file: IFile; memoryId: string; className?: string }) {
  const { attachment, onError } = useSignedMediaAccess(file, undefined, { memoryId });
  return (
    <img
      src={attachment.url || attachment.thumbnail}
      alt=""
      className={className}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => void onError().catch(() => undefined)}
    />
  );
}

/** A record, drawn as in the design: black grooves round an orange label. It turns while music plays. */
export function Vinyl({ spinning, className }: { spinning: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 138 138"
      aria-hidden
      className={cn(className ?? "size-[138px] lg:aspect-square lg:h-full lg:max-h-[138px] lg:w-auto", "shrink-0 animate-[spin_6s_linear_infinite] motion-reduce:animate-none", !spinning && "[animation-play-state:paused]")}
    >
      <circle cx="69" cy="69" r="68.5" fill="#0b0c10" stroke="#333" />
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx="69" cy="69" r={64 - i * 2.6} fill="none" stroke="#1c1e25" strokeWidth="0.8" />
      ))}
      <circle cx="69" cy="69" r="26" fill="#FD661A" />
      <rect x="62" y="52" width="14" height="2" rx="1" fill="#0a0a0a" />
      <circle cx="69" cy="69" r="4" fill="#0a0a0a" />
    </svg>
  );
}
