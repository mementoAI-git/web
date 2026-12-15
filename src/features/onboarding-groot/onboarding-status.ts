import type { IUser } from "@/utility/interface";

type OnboardingUser = Pick<IUser, "onboarding_status" | "onboarded"> | null | undefined;

/** True once the account has finished onboarding; skipping does not count. */
export function isOnboardingComplete(user: OnboardingUser): boolean {
  return user?.onboarding_status === "completed" || user?.onboarded === true;
}

/**
 * True when signing in should go straight into the app: onboarding was
 * finished or skipped. A skipped member is nudged from inside the app (see
 * OnboardingNudgeBanner) rather than sent back to /onboarding at every login.
 */
export function skipsOnboardingAtSignIn(
  session: { onboarded?: boolean; onboarding_status?: string } | null | undefined,
): boolean {
  return (
    session?.onboarded === true ||
    session?.onboarding_status === "completed" ||
    session?.onboarding_status === "skipped"
  );
}
