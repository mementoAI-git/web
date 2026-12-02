/** Mirrors mobile/app/pricing.tsx and mobile/src/features/billing/iap-constants.ts. */
export type BillingInterval = "monthly" | "annual";

/** Same as the app stores (mobile `iap-constants.ts`) and Polar. */
export const PRO_PRICES = { monthly: 9.99, annual: 94.99 } as const;
/** Rounded down like mobile `annual-savings.ts`, so it never promises more than the real saving. */
export const ANNUAL_SAVINGS_PERCENT = Math.floor(
  (1 - PRO_PRICES.annual / (PRO_PRICES.monthly * 12)) * 100,
);

export const FREE_FEATURES = [
  "Add stories, journals, and thoughts",
  "Core chat and memories",
  "Memory insights",
  "Standard uploads and storage (200 MB)",
  "Voice mode (60 minutes a month)",
];
export const PRO_FEATURES = [
  "Everything in Free",
  "More voice mode time",
  "Bigger storage (10 GB)",
];

export function formatPlanPrice(interval: BillingInterval) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(PRO_PRICES[interval]);
}
