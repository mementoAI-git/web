/**
 * One-time consent before anything is sent to the AI service, matching the
 * app: the first chat message or voice call asks first, and nothing is sent
 * until the member agrees. Acceptance is saved on the account, so agreeing on
 * any device covers them all; this browser keeps a copy so the check is instant.
 */
import endpoint from "@/api/endpoint";
import { postJsonQuiet } from "@/api/fetcher";

export const AI_CONSENT_STORAGE_KEY = "memento.ai-consent";
/** Bump when the disclosure changes materially, so everyone is asked again. */
export const AI_CONSENT_VERSION = 1;

export interface AiConsentRecord {
  version: number;
  acceptedAt: string;
}

export type AiConsentMap = Record<string, AiConsentRecord | undefined>;

export function hasAcceptedAiConsent(accepted: AiConsentMap, userId: string | null | undefined): boolean {
  if (!userId) return false;
  const record = accepted[userId];
  return Boolean(record && record.version >= AI_CONSENT_VERSION);
}

export function readAiConsent(storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): AiConsentMap {
  try {
    const parsed: unknown = JSON.parse(storage?.getItem(AI_CONSENT_STORAGE_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as AiConsentMap) : {};
  } catch {
    return {};
  }
}

export function saveAiConsent(
  userId: string,
  storage: Pick<Storage, "getItem" | "setItem"> | undefined = globalThis.localStorage,
  now = new Date(),
): void {
  const next = { ...readAiConsent(storage), [userId]: { version: AI_CONSENT_VERSION, acceptedAt: now.toISOString() } };
  try {
    storage?.setItem(AI_CONSENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private browsing can refuse storage; the member is asked again next time.
  }
}

export interface AiConsentPromptHandlers {
  onAgree: () => void;
  onDecline: () => void;
}

/** Shows the consent dialog; returns false when nothing is mounted to show it. */
export type AiConsentPresenter = (handlers: AiConsentPromptHandlers) => boolean;

export interface AiConsentGateDeps {
  isAccepted: (userId: string | null | undefined) => boolean;
  accept: (userId: string | null | undefined) => void;
  present: AiConsentPresenter;
}

/**
 * Returns `ensureAiConsent(userId)`: resolves true when the member has agreed
 * (now or before) and false when they decline or the prompt can't be shown.
 * Calls made while the prompt is open share its answer.
 */
export function createAiConsentGate(deps: AiConsentGateDeps): (userId: string | null | undefined) => Promise<boolean> {
  let pending: Promise<boolean> | null = null;

  return function ensureAiConsent(userId) {
    if (deps.isAccepted(userId)) return Promise.resolve(true);
    if (pending) return pending;

    pending = new Promise<boolean>((resolve) => {
      let settled = false;
      const settle = (agreed: boolean) => {
        if (settled) return;
        settled = true;
        pending = null;
        resolve(agreed);
      };
      const shown = deps.present({
        onAgree: () => {
          deps.accept(userId);
          settle(true);
        },
        onDecline: () => settle(false),
      });
      if (!shown) settle(false);
    });
    return pending;
  };
}

let presenter: AiConsentPresenter | null = null;

/** The dialog host registers itself here; returns an unregister function. */
export function registerAiConsentPresenter(next: AiConsentPresenter): () => void {
  presenter = next;
  return () => {
    if (presenter === next) presenter = null;
  };
}

/** Synchronous check, so work can start in the same click when consent was given before. */
export function hasAiConsentNow(userId: string | null | undefined): boolean {
  return hasAcceptedAiConsent(readAiConsent(), userId);
}

/** Copies an acceptance saved on the account (from any device) into this browser. */
export function syncAiConsentFromAccount(
  userId: string | null | undefined,
  consent: { version?: number } | null | undefined,
): void {
  if (!userId || !consent || typeof consent.version !== "number") return;
  if (consent.version < AI_CONSENT_VERSION || hasAiConsentNow(userId)) return;
  saveAiConsent(userId);
}

export const ensureAiConsent = createAiConsentGate({
  isAccepted: (userId) => hasAcceptedAiConsent(readAiConsent(), userId),
  accept: (userId) => {
    if (!userId) return;
    saveAiConsent(userId);
    // Saved on the account too; if that fails, this browser still remembers.
    void postJsonQuiet(endpoint.userAiConsent, { version: AI_CONSENT_VERSION });
  },
  present: (handlers) => (presenter ? presenter(handlers) : false),
});
