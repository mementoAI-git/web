import { normalizeSocialProfileUrl, type SocialPlatform } from "@/features/profile/social-accounts";

/** Platforms whose profiles are recognized by a short @handle. */
const handleBaseUrls: Partial<Record<SocialPlatform, string>> = {
  x: "https://x.com/",
  instagram: "https://www.instagram.com/",
};

export function labelFor(key: SocialPlatform, label: string) {
  return key === "x" ? "X / Twitter" : label;
}

/** Shows a saved profile link as @handle until the field is focused. */
export function toDisplayValue(key: SocialPlatform, value: string) {
  if (!handleBaseUrls[key] || !normalizeSocialProfileUrl(key, value)) return value;
  return `@${new URL(value).pathname.replace(/^\/|\/$/g, "")}`;
}

/** Accepts @handle for handle-based platforms. Other values go through URL validation. */
export function toProfileUrlInput(key: SocialPlatform, value: string) {
  const base = handleBaseUrls[key];
  return base && /^@?[\w.]+$/.test(value) && !/^https?/i.test(value)
    ? `${base}${value.replace(/^@/, "")}`
    : value;
}

