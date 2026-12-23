import type { ReactNode, SyntheticEvent } from "react";
import { useNavigate } from "react-router-dom";
import DOMPurify from "isomorphic-dompurify";
import dayjs from "dayjs";
import { CommandItem } from "@/components/ui/command";
import { useModal } from "@/hooks/use-modal";
import { inferMimeType, uploadMimeBaseType } from "@/utility/constant";
import type { IMemory } from "@/utility/interface";

interface SearchItemProps {
  memory: IMemory;
  searchTerm?: string;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightMatches(text: string, searchTerm: string): ReactNode {
  const keywords = searchTerm
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (!text || keywords.length === 0) return text;

  const pattern = new RegExp(`(${keywords.map(escapeRegExp).join("|")})`, "gi");

  return text.split(pattern).map((part, index) =>
    keywords.some((keyword) => keyword.toLowerCase() === part.toLowerCase()) ? (
      <mark
        key={`${part}-${index}`}
        className="rounded-sm bg-v3-brand-strong/15 px-0.5 font-semibold text-inherit"
      >
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function getPreviewText(body: string) {
  const plainText = DOMPurify.sanitize(body || "", {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  })
    .replace(/\s+/g, " ")
    .trim();

  return plainText.length > 150
    ? `${plainText.slice(0, 150).trimEnd()}…`
    : plainText;
}

/** "22 Dec" this year, "3 Dec 2025" before it. */
function formatDate(value?: string) {
  const date = dayjs(value);
  if (!date.isValid()) return "";
  return date.format(date.year() === dayjs().year() ? "D MMM" : "D MMM YYYY");
}

export default function SearchItem({
  memory,
  searchTerm = "",
}: SearchItemProps) {
  const { close, open } = useModal();
  const navigate = useNavigate();

  const handleMemorySelect = () => {
    if (memory.type !== "conversation" && window.innerWidth >= 640) {
      open?.("view-memory", { memoryId: memory._id });
      return;
    }
    navigate(
      `/${memory.type === "conversation" ? "chat" : "stories"}/${memory._id}`,
    );
    close?.("search-memory");
  };

  const imageAttachment = memory.attachments?.find((attachment) => {
    const mimeType = uploadMimeBaseType(
      attachment.type ||
        inferMimeType(attachment.name) ||
        inferMimeType(attachment.url),
    );
    return Boolean(attachment.url) && mimeType.startsWith("image/");
  });
  const fallbackImage = `https://api.dicebear.com/10.x/disco/svg?seed=${encodeURIComponent(memory._id)}`;
  const previewImage = imageAttachment?.url || fallbackImage;
  const previewAlt = imageAttachment?.name || memory.title || "Memory";

  const handleImageError = (event: SyntheticEvent<HTMLImageElement>) => {
    if (event.currentTarget.src !== fallbackImage) {
      event.currentTarget.src = fallbackImage;
    }
  };

  const previewText = getPreviewText(memory?.body || "");

  return (
    <CommandItem
      value={`${memory._id} ${memory.title} ${previewText}`}
      onSelect={handleMemorySelect}
      className="gap-3 rounded-xl px-3 py-2.5 data-[selected=true]:bg-[color-mix(in_srgb,var(--text-neutral-strong)_5%,transparent)] hover:bg-[color-mix(in_srgb,var(--text-neutral-strong)_5%,transparent)] [&>svg:last-child]:hidden"
    >
      <img
        src={previewImage}
        alt={previewAlt}
        className="size-10 shrink-0 rounded-[10px] bg-v3-fill-weak object-cover"
        onError={handleImageError}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="line-clamp-1 font-inter text-[15px] font-medium leading-5 text-v3-text-strong">
          {highlightMatches(memory?.title || "", searchTerm)}
        </span>
        <span className="line-clamp-1 font-inter text-[13px] leading-[18px] text-v3-text-weak">
          {highlightMatches(previewText, searchTerm)}
        </span>
      </div>
      <span className="shrink-0 font-inter text-xs tabular-nums text-v3-text-weaker">
        {formatDate(memory?.created_at)}
      </span>
    </CommandItem>
  );
}
