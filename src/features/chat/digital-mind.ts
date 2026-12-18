/**
 * Your Memento's name and look, matching the app (mobile `features/chat/digital-mind.ts`).
 * Saved on the account (PUT /users/digital-mind) so every device agrees; this
 * browser keeps a copy per account for instant reads. The chosen name goes with
 * chat and voice requests in the `X-Memento-Mind-Name` header.
 */
import { useSyncExternalStore } from "react";

export const DIGITAL_MIND_SHAPES = ["star", "square", "triangle", "diamond"] as const;
export const DIGITAL_MIND_COLOURS = [
  { id: "orange", label: "Orange", fill: "var(--fill-brand-strong)" },
  { id: "blue", label: "Blue", fill: "var(--fill-info-strong)" },
  { id: "green", label: "Green", fill: "var(--fill-success-strong)" },
  { id: "yellow", label: "Yellow", fill: "var(--digital-mind-yellow)" },
  { id: "pink", label: "Pink", fill: "var(--digital-mind-pink)" },
] as const;
export type DigitalMindShape = (typeof DIGITAL_MIND_SHAPES)[number];
export type DigitalMindStyle = DigitalMindShape | "identicon";
export type DigitalMindColour = (typeof DIGITAL_MIND_COLOURS)[number]["id"];
export interface DigitalMindProfile {
  name: string;
  style: DigitalMindStyle;
  colour: DigitalMindColour;
}
export const DEFAULT_DIGITAL_MIND: Readonly<DigitalMindProfile> = Object.freeze({
  name: "My Memento",
  style: "identicon",
  colour: "orange",
});
export const DIGITAL_MIND_NAME_LIMIT = 32;
export const DIGITAL_MIND_STORAGE_KEY = "memento.digital-mind";

export function normalizeDigitalMind(
  value: { name?: unknown; style?: unknown; colour?: unknown } | null | undefined,
): DigitalMindProfile {
  const name =
    typeof value?.name === "string"
      ? value.name
          // eslint-disable-next-line no-control-regex
          .replace(/[\u0000-\u001f\u007f]/g, "")
          .trim()
          .slice(0, DIGITAL_MIND_NAME_LIMIT)
      : "";
  const style = value?.style === "circle" ? "star" : value?.style;
  const colour = value?.colour === "purple" ? "yellow" : value?.colour;
  return {
    name: name || DEFAULT_DIGITAL_MIND.name,
    style: DIGITAL_MIND_SHAPES.find((shape) => shape === style) ?? "identicon",
    colour: DIGITAL_MIND_COLOURS.find((preset) => preset.id === colour)?.id ?? "orange",
  };
}

export function digitalMindFill(colour: DigitalMindColour): string {
  return (DIGITAL_MIND_COLOURS.find((preset) => preset.id === colour) ?? DIGITAL_MIND_COLOURS[0]).fill;
}

/** The custom name, or undefined while it is still the default. */
export function configuredDigitalMindName(profile?: { name?: unknown }): string | undefined {
  const name = normalizeDigitalMind(profile).name;
  return name === DEFAULT_DIGITAL_MIND.name ? undefined : name;
}

export function digitalMindNameHeaders(name?: string): Record<string, string> {
  if (!name) return {};
  try {
    return { "X-Memento-Mind-Name": encodeURIComponent(name) };
  } catch {
    return {};
  }
}

// ── Storage ──

type ProfileMap = Record<string, DigitalMindProfile | undefined>;
const listeners = new Set<() => void>();
let cache: { raw: string | null; profiles: ProfileMap } | null = null;
let activeUserId: string | null = null;

function readProfiles(): ProfileMap {
  let raw: string | null = null;
  try {
    raw = globalThis.localStorage?.getItem(DIGITAL_MIND_STORAGE_KEY) ?? null;
  } catch {
    raw = null;
  }
  if (cache && cache.raw === raw) return cache.profiles;
  let profiles: ProfileMap = {};
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) profiles = parsed as ProfileMap;
  } catch {
    profiles = {};
  }
  cache = { raw, profiles };
  return profiles;
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === DIGITAL_MIND_STORAGE_KEY) listener();
  };
  globalThis.addEventListener?.("storage", onStorage);
  return () => {
    listeners.delete(listener);
    globalThis.removeEventListener?.("storage", onStorage);
  };
}

export function getDigitalMind(userId: string | null | undefined): DigitalMindProfile {
  return normalizeDigitalMind(userId ? readProfiles()[userId] : undefined);
}

export function saveDigitalMind(userId: string, profile: DigitalMindProfile): void {
  if (!userId) return;
  const next = { ...readProfiles(), [userId]: normalizeDigitalMind(profile) };
  try {
    globalThis.localStorage?.setItem(DIGITAL_MIND_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage can be full or blocked; keep it for this visit at least.
    cache = { raw: JSON.stringify(next), profiles: next };
  }
  emit();
}

/** Takes the account's saved look (set on any device) as this browser's copy. */
export function syncDigitalMindFromAccount(
  userId: string | null | undefined,
  saved: { name?: unknown; style?: unknown; colour?: unknown } | null | undefined,
): void {
  if (!userId || !saved) return;
  const next = normalizeDigitalMind(saved);
  const current = readProfiles()[userId];
  if (current && JSON.stringify(normalizeDigitalMind(current)) === JSON.stringify(next)) return;
  saveDigitalMind(userId, next);
}

/** The signed-in account whose name goes with AI requests. Set by the dashboard layout. */
export function setDigitalMindAccount(userId: string | null | undefined): void {
  activeUserId = userId || null;
}

/** Headers for chat and voice requests: the custom name, if there is one. */
export function currentDigitalMindHeaders(): Record<string, string> {
  if (!activeUserId) return {};
  return digitalMindNameHeaders(configuredDigitalMindName(readProfiles()[activeUserId]));
}

export function useDigitalMind(userId: string | null | undefined): DigitalMindProfile {
  const stored = useSyncExternalStore(
    subscribe,
    () => (userId ? readProfiles()[userId] : undefined),
    () => undefined,
  );
  return normalizeDigitalMind(stored);
}
