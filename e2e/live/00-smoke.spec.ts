import { expect, test } from "@playwright/test";
import { createVerifiedAccount, loginInBrowser, readyMember, watchForBreakage } from "./support";

test("a new member is sent to onboarding after logging in", async ({ page, request }) => {
  const watch = watchForBreakage(page);
  const account = await createVerifiedAccount(request, "smoke");
  await loginInBrowser(page, account);
  await expect(page).toHaveURL(/\/onboarding/);
  watch.assertClean();
});

test("an onboarded member lands inside the app", async ({ page, request }) => {
  const watch = watchForBreakage(page);
  await readyMember(page, request, "smoke-ready");
  await expect(page).not.toHaveURL(/\/onboarding|\/login/);
  watch.assertClean();
});

// A member who skipped onboarding is let into the app by the route guard and
// by the mobile app, so logging in must not send them back to onboarding.
test("a member who skipped onboarding is not sent back to it at login", async ({ page, request }) => {
  const { createVerifiedAccount: create, apiLogin, skipOnboarding } = await import("./support");
  const account = await create(request, "skipped");
  await skipOnboarding(request, await apiLogin(request, account));
  await loginInBrowser(page, account);
  await expect(page).not.toHaveURL(/\/onboarding|\/login/);
});
