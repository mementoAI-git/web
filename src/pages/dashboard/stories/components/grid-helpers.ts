import type { IMemory } from "@/utility/interface";

function getStableHash(source: string) {
  let hash = 0;
  for (let index = 0; index < source.length; index += 1) {
    hash = source.charCodeAt(index) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

export function getCardSeed(memory: IMemory, title: string) {
  return getStableHash(memory._id || memory.prompt_text || memory.title || title);
}

export function pickBySeed<T>(items: readonly T[], seed: number): T {
  return items[seed % items.length];
}

/** Every story card and list row shares this outline, so photos, text and recordings read as one set. */
export const STORY_CARD_BORDER = "border border-stroke-neutral-weak";
