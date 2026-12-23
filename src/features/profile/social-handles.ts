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


/** Platforms whose handles read with an @ in front. */
const atPlatforms = new Set<SocialPlatform>(["x", "instagram", "youtube", "bluesky"]);
/** Path parts that sit before the handle and say nothing about the person. */
const pathPrefixes = new Set(["in", "profile", "channel", "c", "user", "company"]);

/**
 * The short name a profile link goes by, for showing in a list: "@groot" for
 * https://x.com/groot, "groot" for https://www.linkedin.com/in/groot.
 */
export function profileHandle(key: SocialPlatform, value: string) {
  try {
    const parts = new URL(value).pathname.split("/").filter((part) => part && !pathPrefixes.has(part.toLowerCase()));
    const name = parts.at(-1)?.replace(/^@/, "");
    if (!name) return value;
    return atPlatforms.has(key) ? `@${name}` : name;
  } catch {
    return value;
  }
}
