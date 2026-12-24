import type { FilePreviewItemBase } from "./index";
import { useSignedMediaAccess } from "@/features/media/signed-media-access";

export default function ImagePreview({ alt, ...props }: FilePreviewItemBase & { alt?: string }) {
  const { src, onError } = useSignedMediaAccess(props);
  return <img src={src} onError={onError} alt={alt || props.name || "Previewed image"} className="max-h-[min(100%,800px)] max-w-[min(100%,1200px)] rounded-lg object-contain shadow-lg" />;
}
