import dayjs from "dayjs";

import { FREE_VOICE_MINUTES } from "./free-voice-minutes";
import type { SubscriptionUsage } from "./types";

/** Free members can add up to this many connections (the API enforces it). */
export const FREE_CONNECTION_LIMIT = 2;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export interface UsageMeter {
  title: string;
  /** The "x / y" line beside the title. */
  value: string;
  /** Percent used, or null when the plan has no limit. */
  percent: number | null;
  detail: string;
  warning: string | null;
}

/** Voice mode minutes, worded like the mobile app ("45 of 60 free min left"). */
export function voiceMeter(usage: SubscriptionUsage | undefined, isProOrAbove: boolean): UsageMeter {
  const limit = usage?.voice_seconds_limit;
  if (isProOrAbove || typeof limit !== "number" || limit <= 0) {
    return {
      title: "Voice mode",
      value: isProOrAbove ? "Unlimited" : `${FREE_VOICE_MINUTES} min a month`,
      percent: null,
      detail: isProOrAbove
        ? "Your plan has no monthly limit on voice mode."
        : `Free includes ${FREE_VOICE_MINUTES} minutes of voice mode each month.`,
      warning: null,
    };
  }
  const limitMin = Math.round(limit / 60);
  const usedSeconds = Math.min(limit, Math.max(0, usage?.voice_seconds_used ?? limit - (usage?.voice_seconds_left ?? limit)));
  const leftSeconds = Math.max(0, usage?.voice_seconds_left ?? limit - usedSeconds);
  // Round used up and left down, so "left" never promises time that isn't there.
  const usedMin = Math.min(limitMin, Math.ceil(usedSeconds / 60));
  const leftMin = Math.floor(leftSeconds / 60);
  const usedUp = leftMin === 0;
  const resets = usage?.voice_allowance_resets_at && dayjs(usage.voice_allowance_resets_at).isValid()
    ? dayjs(usage.voice_allowance_resets_at).format("MMM D")
    : null;
  const left = usedUp ? `All ${limitMin} free min used` : `${leftMin} of ${limitMin} free min left`;
  return {
    title: "Voice mode",
    value: `${usedMin} / ${limitMin} min Used`,
    percent: Math.min(100, Math.round((usedSeconds / limit) * 100)),
    detail: resets ? `${left} · Starts over ${resets}` : left,
    warning: usedUp ? "You’ve used this month’s free voice minutes. Upgrade for unlimited voice mode." : null,
  };
}

/** People the member has invited, against the free plan's limit. */
export function connectionsMeter(usage: SubscriptionUsage | undefined, isProOrAbove: boolean): UsageMeter {
  const count = Math.max(0, usage?.beneficiary_count ?? 0);
  if (isProOrAbove) {
    return {
      title: "People",
      value: plural(count, "connection", "connections"),
      percent: null,
      detail: "Your plan has no limit on connections.",
      warning: null,
    };
  }
  const left = Math.max(0, FREE_CONNECTION_LIMIT - count);
  return {
    title: "People",
    value: `${count} / ${FREE_CONNECTION_LIMIT} connections Used`,
    percent: Math.min(100, Math.round((count / FREE_CONNECTION_LIMIT) * 100)),
    detail: left ? `${plural(left, "connection", "connections")} left` : "No connections left",
    warning: left ? null : "You’ve added all your free connections. Upgrade for unlimited connections.",
  };
}
