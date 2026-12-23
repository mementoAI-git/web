import { inferMimeType, uploadMimeBaseType } from "@/utility/constant";
import type { IFile, IMemory } from "@/utility/interface";

function isImage(file: IFile) {
  return uploadMimeBaseType(
    file.type || inferMimeType(file.name) || inferMimeType(file.url),
  ).startsWith("image/");
}

/** The story's first picture: a thumbnail, or an image attachment. */
export function storyArtworkFile(memory: IMemory) {
  return memory.attachments?.find(
    (attachment) =>
      attachment.thumbnail || (attachment.url && isImage(attachment)),
  );
}
