import type { EnrichmentCategory } from "@/features/enrichment/enrichment-categories";

/** Memento speaks first about a field or a story; nothing from the host is posted. */
export type ChatOpener =
  | { kind: "field"; field: EnrichmentCategory }
  | { kind: "story"; story: string };

export function isChatOpener(value: unknown): value is ChatOpener {
  if (!value || typeof value !== "object") return false;
  const opener = value as Record<string, unknown>;
  return (
    (opener.kind === "field" && typeof opener.field === "string") ||
    (opener.kind === "story" && typeof opener.story === "string")
  );
}
