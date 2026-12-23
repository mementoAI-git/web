import { useState } from "react";
import { useSignedMediaAccess } from "@/features/media/signed-media-access";
import { getQuestionIdenticonUrl } from "@/features/explore/question-identicon";
import { storyArtworkFile } from "./story-artwork";
import type { IFile, IMemory } from "@/utility/interface";

const imageClass =
  "size-10 shrink-0 rounded-lg object-cover bg-fill-neutral-weak";
function MediaThumbnail({ file, memoryId, className }: { file: IFile; memoryId: string; className?: string }) {
  const { attachment, onError } = useSignedMediaAccess(file, undefined, {
    memoryId,
  });
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const preview = attachment.thumbnail || attachment.url;
  const fallback = getQuestionIdenticonUrl(memoryId);
  const src = failedSrc === preview ? fallback : preview;
  const handleError = async () => {
    try {
      const refreshed = await onError();
      if ((refreshed.thumbnail || refreshed.url) === preview)
        setFailedSrc(preview);
    } catch {
      setFailedSrc(preview);
    }
  };
  return (
    <img
      src={src}
      alt=""
      className={className ?? imageClass}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={src === fallback ? undefined : () => void handleError()}
    />
  );
}
/** Artwork for list rows only; grid media rendering stays independent. `className` resizes it. */
export function StoryListThumbnail({ memory, className }: { memory: IMemory; className?: string }) {
  const file = storyArtworkFile(memory);
  return file ? (
    <MediaThumbnail key={file._id} file={file} memoryId={memory._id} className={className} />
  ) : (
    <img
      src={getQuestionIdenticonUrl(memory._id)}
      alt=""
      className={className ?? imageClass}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
    />
  );
}
