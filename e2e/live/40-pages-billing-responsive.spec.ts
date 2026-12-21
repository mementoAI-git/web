// Page sweep, onboarding, pricing/billing states, themes, phone layout and
// session expiry, against the real local API. See e2e/live/README.md.
import { execFileSync } from "node:child_process";
import { PNG } from "pngjs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import {
  api,
  apiLogin,
  completeOnboarding,
  createVerifiedAccount,
  loginInBrowser,
  readyMember,
  watchForBreakage,
  type Account,
} from "./support";

const SHOTS = "test-results/live-pages/40";

/** Text a member should never see. */
const BROKEN_TEXT = /\bundefined\b|\bNaN\b|\[object Object\]/;
/** Product language: never these words in the UI. */
const BANNED_COPY = /beneficiar|AI twin|\bbeta\b/i;
/** The overview greeting ("Good afternoon, Ada.", "Back at it, Ada?"); question greetings end in "?". */
// Every greeting welcome-section.tsx picks from, at any hour.
const GREETING = /(morning|afternoon|evening|welcome back|back at it|ready to reflect|up early today|starting the day early|rise and shine|keeping a late night|night owl mode|burning the midnight oil|still going|can't sleep|late night session),\s+\S+[.?]/i;

/** Every main route with text that proves its main content rendered. */
const ROUTES: { path: string; main: RegExp; url?: RegExp }[] = [
  { path: "/overview", main: GREETING },
  { path: "/chat", main: /What shall we talk about\?/, url: /\/chat(\/new)?$/ },
  { path: "/stories", main: /No stories yet/ },
  { path: "/explore", main: /Growing Up/ },
  { path: "/explore/categories", main: /Growing Up/ },
  { path: "/explore/categories/growing-up", main: /Growing Up[\s\S]*(No prompts available|topics)/ },
  { path: "/insights", main: /My insights[\s\S]*(observations are taking shape|Memories saved)/ },
  { path: "/pricing", main: /Plans that grow with your memories/ },
  { path: "/settings", main: /People & Groups/ },
  { path: "/ai-health", main: /AI Health/ },
];

const SETTINGS_TAB_MAIN: Record<string, RegExp> = {
  "/settings/general": /Your name and birthday/,
  "/settings/security": /Password[\s\S]*Passkeys/,
  "/settings/beneficiary": /People & groups[\s\S]*No people yet/i,
  "/settings/privacy": /Delete your account/,
  "/settings/billing": /Unlock more with Pro/,
};

/** Visible text of the app, without the dev-only annotation toolbar. */
async function appText(page: Page): Promise<string> {
  return page.evaluate(() => document.body.innerText ?? "");
}

async function expectRendered(page: Page, main: RegExp, label: string) {
  await expect(page.locator("body"), `${label}: main content`).toContainText(main, { timeout: 20_000 });
  // Let late requests (usage, prompts) settle before reading the page.
  await page.waitForLoadState("networkidle").catch(() => undefined);
  const text = await appText(page);
  expect(text, `${label}: broken text on the page`).not.toMatch(BROKEN_TEXT);
  expect.soft(text.match(BANNED_COPY)?.[0] ?? null, `${label}: product language`).toBeNull();
  await expect(page.getByText(/Retry (loading|subscription|profile|session)|Something went wrong/i), `${label}: error state`).toHaveCount(0);
}

async function expectNoHorizontalOverflow(page: Page, label: string) {
  const { scrollWidth, innerWidth, offenders } = await page.evaluate(() => {
    const el = document.scrollingElement ?? document.documentElement;
    const offenders = [...document.querySelectorAll<HTMLElement>("body *")]
      .filter((n) => {
        const r = n.getBoundingClientRect();
        return r.width > 0 && r.right > window.innerWidth + 1 && getComputedStyle(n).position !== "fixed";
      })
      .slice(0, 5)
      .map((n) => `${n.tagName.toLowerCase()}.${String(n.className).slice(0, 60)} right=${Math.round(n.getBoundingClientRect().right)}`);
    return { scrollWidth: el.scrollWidth, innerWidth: window.innerWidth, offenders };
  });
  expect(scrollWidth, `${label}: page scrolls sideways (${offenders.join("; ")})`).toBeLessThanOrEqual(innerWidth);
}

async function settingsTabLinks(page: Page): Promise<string[]> {
  await page.goto("/settings");
  const nav = page.getByRole("navigation", { name: "Settings sections" });
  await expect(nav.getByRole("link").first()).toBeVisible();
  return nav.getByRole("link").evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
}

async function sweep(page: Page, phone: boolean) {
  const watch = watchForBreakage(page);
  const visit = async (path: string, main: RegExp, url?: RegExp) => {
    await page.goto(path);
    await expect(page, path).toHaveURL(url ?? new RegExp(`${path.replace(/[/]/g, "\\/")}$`));
    await expectRendered(page, main, path);
    if (phone) {
      await expectNoHorizontalOverflow(page, path);
      await page.screenshot({ path: `${SHOTS}/phone${path.replace(/\//g, "_")}.png` });
    }
  };
  for (const route of ROUTES) await visit(route.path, route.main, route.url);
  const tabs = await settingsTabLinks(page);
  // Billing opens from the plan card, not this list.
  expect([...tabs, "/settings/billing"].sort()).toEqual(Object.keys(SETTINGS_TAB_MAIN).sort());
  for (const tab of Object.keys(SETTINGS_TAB_MAIN)) await visit(tab, SETTINGS_TAB_MAIN[tab]);
  watch.assertClean();
}

// ---------------------------------------------------------------------------
// 1. Page sweep
// ---------------------------------------------------------------------------

test.describe("page sweep", () => {
  test("every main page renders cleanly for a new member (desktop)", async ({ page, request }) => {
    test.setTimeout(240_000);
    await readyMember(page, request, "sweep");
    await sweep(page, false);
  });

  test("every main page renders cleanly and fits a phone screen @mobile", async ({ page, request }) => {
    test.setTimeout(240_000);
    await readyMember(page, request, "sweep-phone");
    await sweep(page, (page.viewportSize()?.width ?? 1280) < 768);
  });
});

// ---------------------------------------------------------------------------
// 2. 404 and logged-out redirects
// ---------------------------------------------------------------------------

test.describe("routing", () => {
  test("an unknown route shows the 404 page and its buttons work @mobile", async ({ page, request }) => {
    await readyMember(page, request, "notfound");
    const watch = watchForBreakage(page);
    await page.goto("/definitely-not-a-page");
    await expect(page.getByText(/Error 404/i)).toBeVisible();
    await expect(page.getByText(/couldn’t\s*find that page/)).toBeVisible();
    await page.getByRole("button", { name: "Overview" }).click();
    await expect(page).toHaveURL(/\/overview$/);
    // An unknown settings tab falls back to the settings hub.
    await page.goto("/settings/not-a-tab");
    await expect(page).toHaveURL(/\/settings$/);
    watch.assertClean();
  });

  test("an unknown topic category falls back to Topics and an unknown story id says so", async ({ page, request }) => {
    await readyMember(page, request, "notfound-ids");
    const watch = watchForBreakage(page);
    await page.goto("/explore/categories/not-a-category");
    await expect(page).toHaveURL(/\/explore$/);
    await expect(page.getByText("Growing Up")).toBeVisible();

    const path = "/stories/000000000000000000000000";
    await page.goto(path);
    await page.waitForLoadState("networkidle").catch(() => undefined);
    await page.waitForTimeout(1500);
    const text = await appText(page);
    await page.screenshot({ path: `${SHOTS}/unknown-story.png` });
    expect(text, path).not.toMatch(BROKEN_TEXT);
    expect(text, `${path}: should tell the member it doesn't exist`).toMatch(
      /not found|doesn’t exist|does not exist|couldn’t find|no longer|deleted|unavailable|404/i,
    );
    watch.assertClean();
  });

  for (const target of ["/stories", "/settings/billing?tab=overview", "/explore/categories/growing-up"]) {
    test(`logged out, ${target} redirects to login and back after login`, async ({ page, request }) => {
      const account = await createVerifiedAccount(request, "redirect");
      await completeOnboarding(request, await apiLogin(request, account));
      await page.goto(target);
      await expect(page).toHaveURL(/\/login\?redirect=/);
      expect(decodeURIComponent(new URL(page.url()).searchParams.get("redirect") ?? "")).toBe(target);
      await page.getByLabel(/email/i).first().fill(account.email);
      await page.getByLabel(/password/i).first().fill(account.password);
      await page.getByRole("button", { name: /^(log ?in|sign ?in|continue)$/i }).first().click();
      const u = new URL(target, "http://x");
      await expect(page).toHaveURL(new RegExp(`${u.pathname.replace(/\//g, "\\/")}(\\?|$)`), { timeout: 20_000 });
      expect(new URL(page.url()).search).toBe(u.search);
    });
  }
});

// ---------------------------------------------------------------------------
// 3. Onboarding through the UI
// ---------------------------------------------------------------------------

async function profile(request: APIRequestContext, token: string) {
  const res = await api(request, "get", "/users/profile", { token });
  expect(res.status).toBe(200);
  return res.body.data as Record<string, unknown>;
}

async function newMemberAtOnboarding(page: Page, request: APIRequestContext, tag: string) {
  const account = await createVerifiedAccount(request, tag);
  await loginInBrowser(page, account);
  await expect(page).toHaveURL(/\/onboarding/);
  return { account, token: await apiLogin(request, account) };
}

const header = (page: Page) => page.locator("header");
const cont = (page: Page) => page.getByRole("button", { name: "Continue", exact: true });

test.describe("onboarding", () => {
  test("every step can be completed, back works, and reloads keep progress @mobile", async ({ page, request }) => {
    test.setTimeout(180_000);
    const watch = watchForBreakage(page);
    const { account, token } = await newMemberAtOnboarding(page, request, "onb-full");

    // Welcome
    await expect(page.getByText(/welcome\s*to Memento/i)).toBeVisible();
    await page.getByRole("link", { name: "Continue" }).click();
    await expect(page).toHaveURL(/\/onboarding\/nickname$/);

    // Nickname: back, then forward again
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/\/onboarding\/welcome$/);
    await page.getByRole("link", { name: "Continue" }).click();
    await expect(cont(page)).toBeDisabled();
    await page.getByLabel("Name").fill("   ");
    await expect(cont(page)).toBeDisabled();
    await page.getByLabel("Name").fill("Ace");
    await cont(page).click();
    await expect(page).toHaveURL(/\/onboarding\/misc$/);
    expect((await profile(request, token)).nickname).toBe("Ace");

    // Misc step 1: reasons
    await expect(page.getByText(/Okay\s+Ace, let’s get started/)).toBeVisible();
    await expect(cont(page)).toBeDisabled();
    await page.getByRole("button", { name: "Preserve memories I don’t want to lose" }).click();
    await page.getByRole("button", { name: "Just exploring" }).click();
    await cont(page).click();

    // Misc step 2: about, then reload mid-step
    await expect(page.getByText(/Tell us a little bit about yourself/)).toBeVisible();
    await page.getByLabel("Enter About info").first().fill("I fix old radios and grow tomatoes.");
    await page.reload();
    await expect(page.getByText(/Tell us a little bit about yourself/)).toBeVisible();
    await expect(page.getByLabel("Enter About info").first()).toHaveValue("I fix old radios and grow tomatoes.");
    // An inspiration chip starts a new sentence and leaves the caret after it.
    await page.getByRole("button", { name: /^What you care about/ }).click();
    await expect(page.getByLabel("Enter About info").first()).toBeFocused();
    await page.keyboard.type("music.");
    await expect(page.getByLabel("Enter About info").first()).toHaveValue("I fix old radios and grow tomatoes. I care about music.");

    // Back to step 1 keeps the reasons
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByRole("button", { name: "Just exploring" })).toHaveAttribute("aria-pressed", "true");
    await cont(page).click();
    await cont(page).click();

    // Misc step 3: areas (2 to 3)
    await expect(page.getByText(/Which parts of your life/)).toBeVisible();
    await page.getByRole("button", { name: "Work & Purpose" }).click();
    await expect(cont(page)).toBeDisabled();
    await page.getByRole("button", { name: "Heritage & Roots" }).click();
    await page.getByRole("button", { name: "Hopes & Legacy" }).click();
    await expect(page.getByRole("button", { name: "Everyday life" })).toBeDisabled();
    await cont(page).click();

    // Summary, reload, back, forward
    await expect(page).toHaveURL(/\/onboarding\/summary$/);
    const checkSummary = async () => {
      await expect(page.getByText(/Alright\s+Ace/)).toBeVisible();
      await expect(page.getByText(/preserve memories I don’t want to lose, and explore Memento/)).toBeVisible();
      await expect(page.getByText("I fix old radios and grow tomatoes. I care about music.")).toBeVisible();
      for (const area of ["Work & Purpose", "Heritage & Roots", "Hopes & Legacy"]) {
        await expect(page.getByText(area)).toBeVisible();
      }
    };
    await checkSummary();
    await page.reload();
    await checkSummary();
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText(/Which parts of your life/)).toBeVisible();
    await cont(page).click();
    await checkSummary();
    if ((page.viewportSize()?.width ?? 1280) < 768) await expectNoHorizontalOverflow(page, "onboarding summary");

    // The summary saves the answers, then the people step is last.
    await cont(page).click();
    await expect(page).toHaveURL(/\/onboarding\/beneficiary$/, { timeout: 20_000 });
    await expect(page.getByText(/let’s invite your people/)).toBeVisible();
    expect((await profile(request, token)).onboarding_status).toBe("completed");
    if ((page.viewportSize()?.width ?? 1280) < 768) await expectNoHorizontalOverflow(page, "onboarding people step");

    // Finish
    await cont(page).click();
    await expect(page).toHaveURL(/\/overview$/, { timeout: 20_000 });
    await expect(page.getByText(new RegExp(GREETING.source.replace("\\S+", "Ace"), "i"))).toBeVisible();
    const me = await profile(request, token);
    expect(me.onboarding_status).toBe("completed");

    // A later login lands in the app, not onboarding.
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    await loginInBrowser(page, account);
    await expect(page).not.toHaveURL(/\/onboarding/);
    watch.assertClean();
  });

  test("skip from the welcome step lands in the app", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { token } = await newMemberAtOnboarding(page, request, "onb-skip-welcome");
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page).toHaveURL(/\/overview$/);
    expect((await profile(request, token)).onboarding_status).toBe("skipped");
    watch.assertClean();
  });

  test("skip from the nickname, misc and summary steps lands in the app and keeps answers", async ({ page, request }) => {
    test.setTimeout(180_000);
    const watch = watchForBreakage(page);

    // Nickname step, via the header Skip.
    let m = await newMemberAtOnboarding(page, request, "onb-skip-nick");
    await page.goto("/onboarding/nickname");
    await header(page).getByRole("button", { name: /Skip/ }).click();
    await expect(page).toHaveURL(/\/overview$/);
    expect((await profile(request, m.token)).onboarding_status).toBe("skipped");

    // Misc step 2, with answers given so far.
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    m = await newMemberAtOnboarding(page, request, "onb-skip-misc");
    await page.goto("/onboarding/misc");
    await page.getByRole("button", { name: "Reflect and understand myself better" }).click();
    await cont(page).click();
    await page.getByLabel("Enter About info").first().fill("Half-finished answer");
    await header(page).getByRole("button", { name: /Skip/ }).click();
    await expect(page).toHaveURL(/\/overview$/);
    expect((await profile(request, m.token)).onboarding_status).toBe("skipped");
    const details = await api(request, "get", "/users/onboarding-details", { token: m.token });
    expect(JSON.stringify(details.body.data)).toContain("Half-finished answer");
    expect(JSON.stringify(details.body.data)).toContain("self_understanding");

    // Summary step.
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    m = await newMemberAtOnboarding(page, request, "onb-skip-summary");
    await page.goto("/onboarding/summary");
    await expect(page.getByText(/you’re ready to dive right in/)).toBeVisible();
    await header(page).getByRole("button", { name: /Skip/ }).click();
    await expect(page).toHaveURL(/\/overview$/);
    watch.assertClean();
  });

  test("the people step invites connections, enforces the free limit, and can be skipped", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await newMemberAtOnboarding(page, request, "onb-people");
    await page.goto("/onboarding/beneficiary");
    await expect(page.getByText(/let’s invite your people/)).toBeVisible();
    await expect.soft(page.locator("body"), "product language on the people step").not.toContainText(BANNED_COPY);

    // Validation
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Send invite" }).click();
    await expect(page.getByText(/Invalid email address/)).toBeVisible();

    // Two invites work on the free plan.
    for (const n of [1, 2]) {
      const email = `friend${n}-${Date.now()}@e2e.local`;
      await page.getByLabel("Email").fill(email);
      await page.getByRole("button", { name: "Send invite" }).click();
      await expect(page.getByText(email)).toBeVisible();
    }
    // A third hits the free limit and says so.
    await page.getByLabel("Email").fill(`friend3-${Date.now()}@e2e.local`);
    await page.getByRole("button", { name: "Send invite" }).click();
    await expect(page.getByText(/up to 2 connections/i)).toBeVisible();

    await page.getByRole("button", { name: "Skip for now" }).click();
    await expect(page).toHaveURL(/\/overview$/);
    expect(account.email).toBeTruthy();
    watch.assertClean();
  });

  // The summary saves the answers and opens the people step; there, Skip for
  // now only skips inviting, so onboarding stays completed.
  test("the people step is reachable from the onboarding flow", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { token } = await newMemberAtOnboarding(page, request, "onb-people-flow");
    await page.goto("/onboarding/summary");
    await cont(page).click();
    await expect(page).toHaveURL(/\/onboarding\/beneficiary$/, { timeout: 10_000 });
    await page.getByRole("button", { name: "Prev" }).click();
    await expect(page).toHaveURL(/\/onboarding\/summary$/);
    await cont(page).click();
    await expect(page).toHaveURL(/\/onboarding\/beneficiary$/, { timeout: 10_000 });
    await page.getByRole("button", { name: "Skip for now" }).click();
    await expect(page).toHaveURL(/\/overview$/);
    expect((await profile(request, token)).onboarding_status).toBe("completed");
    watch.assertClean();
  });
});

// ---------------------------------------------------------------------------
// 4. Pricing and billing
// ---------------------------------------------------------------------------

function mongo(script: string): string {
  return execFileSync("docker", ["exec", "memento-e2e-mongo", "mongosh", "memento_e2e", "--quiet", "--eval", script], {
    encoding: "utf8",
  });
}

const DAY = 86_400_000;

async function setSubscription(request: APIRequestContext, token: string, fields: Record<string, unknown>) {
  const me = await profile(request, token);
  // Make sure the record exists (the summary creates it), then overwrite it.
  expect((await api(request, "get", "/billing/subscription", { token })).status).toBe(200);
  const set = Object.entries(fields)
    .map(([k, v]) => `${JSON.stringify(k)}: ${v instanceof Date ? `new Date(${v.getTime()})` : JSON.stringify(v)}`)
    .join(", ");
  mongo(`db.subscriptions.updateOne({user_id: ${JSON.stringify(String(me._id))}}, {$set: {${set}}})`);
  const summary = await api(request, "get", "/billing/subscription", { token });
  return summary.body.data as Record<string, unknown>;
}

const proPolar = (periodEnd: Date) => ({
  tier: "pro",
  status: "active",
  payment_provider: "polar",
  provider_subscription_id: "sub_e2e_polar",
  billing_interval: "monthly",
  current_period_start: new Date(periodEnd.getTime() - 30 * DAY),
  current_period_end: periodEnd,
  cancel_at_period_end: false,
  has_used_trial: true,
});

const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

async function openPricing(page: Page) {
  await page.goto("/pricing");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Plans that grow with your memories")).toBeVisible();
  await expect(dialog.getByText(/Loading your plan/)).toHaveCount(0);
  return dialog;
}

async function openBilling(page: Page) {
  await page.goto("/settings/billing");
  const plan = page.getByRole("region", { name: "Current plan" });
  await expect(plan).toBeVisible();
  return plan;
}

test.describe("pricing and billing", () => {
  test("a free member sees the free plan and storage usage", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    await readyMember(page, request, "price-free");
    const dialog = await openPricing(page);
    await expect(dialog.getByRole("button", { name: "Current plan" })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Start 14-day trial" })).toBeEnabled();
    await expect(dialog.getByText("$9.99")).toBeVisible();
    await dialog.getByRole("radio", { name: "Annual" }).or(dialog.getByRole("button", { name: "Annual" })).click();
    await expect(dialog.getByText("/ year")).toBeVisible();
    await expect(dialog.getByText(/Cancel plan|Manage plan/)).toHaveCount(0);

    await page.getByRole("button", { name: "Close" }).click();
    await expect(page).toHaveURL(/\/overview$/);

    const plan = await openBilling(page);
    await expect(plan).toContainText("Unlock more with Pro");
    await expect(page.getByText(/0 B \/ 200 MB Used/)).toBeVisible();

    // Settings hub card
    await page.goto("/settings");
    await expect(page.getByRole("region", { name: "Your plan" })).toContainText("memento. free");
    watch.assertClean();
  });

  // Free limits (60 voice minutes, 2 connections) shown with what's been used.
  test("a free member sees voice minutes and connections used", async ({ page, request }) => {
    await readyMember(page, request, "price-usage");
    await openBilling(page);
    await expect(page.getByText(/\b60\b.*min|minutes (left|used)/i).first()).toBeVisible({ timeout: 5_000 });
    await expect(page.getByText(/\b0\s*(of|\/)\s*2\b.*(connection|people)/i).first()).toBeVisible({ timeout: 5_000 });
  });

  test("starting checkout without a payment provider fails gracefully", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    await readyMember(page, request, "price-checkout");
    const dialog = await openPricing(page);
    const [res] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/billing/checkout")),
      dialog.getByRole("button", { name: "Start 14-day trial" }).click(),
    ]);
    // Polar has no token locally; the API refuses the checkout.
    expect(res.ok()).toBeFalsy();
    const body = await res.json().catch(() => ({}));
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
    const toast = await page.locator("[data-sonner-toast]").first().innerText();
    expect(toast, "toast text").not.toMatch(BROKEN_TEXT);
    // Bug: the API's config error ("Polar access token is not configured
    // (POLAR_ACCESS_TOKEN)") is shown to the member verbatim.
    expect.soft(toast, "toast should not leak provider internals").not.toMatch(/polar|token|axios|status code|ECONN/i);
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(dialog.getByRole("button", { name: "Start 14-day trial" })).toBeEnabled();
    await page.screenshot({ path: `${SHOTS}/checkout-failed.png` });
    test.info().annotations.push({ type: "checkout", description: `${res.status()} ${JSON.stringify(body)} toast=${toast}` });
    // A 5xx from checkout is the expected local failure; everything else must be clean.
    expect(watch.problems.filter((p) => !p.includes("/billing/checkout"))).toEqual([]);
  });

  test("pro active, cancel at period end, and past due show the right plan", async ({ page, request }) => {
    test.setTimeout(150_000);
    const watch = watchForBreakage(page);
    const { token } = await readyMember(page, request, "price-pro");
    const end = new Date(Date.now() + 20 * DAY);

    // Pro, active
    let s = await setSubscription(request, token, proPolar(end));
    expect(s.tier).toBe("pro");
    expect(s.can_manage_subscription).toBe(true);
    let dialog = await openPricing(page);
    await expect(dialog.getByRole("button", { name: "Current plan" })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Downgrade to free" })).toBeEnabled();
    await expect(dialog.getByRole("button", { name: "Cancel plan" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /Start 14-day trial|Subscribe to Pro/ })).toHaveCount(0);
    let plan = await openBilling(page);
    await expect(plan).toContainText("You’re on Memento Pro");
    await expect(plan).toContainText(`Renews ${fmt(end)}`);
    await page.goto("/settings");
    await expect(page.getByRole("region", { name: "Your plan" })).toContainText("memento. pro");
    // Bug: the sidebar offers "Upgrade plan" to every member (dashboard-sidebar.tsx).
    await expect.soft(page.getByRole("button", { name: /Upgrade plan/ }), "sidebar upsell for a Pro member").toHaveCount(0);

    // Pro, cancellation scheduled
    s = await setSubscription(request, token, { cancel_at_period_end: true });
    expect(s.tier).toBe("pro");
    dialog = await openPricing(page);
    await expect(dialog.getByText("Cancellation scheduled")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Keep plan" })).toBeEnabled();
    await expect(dialog.getByRole("button", { name: "Downgrade to free" })).toBeDisabled();
    plan = await openBilling(page);
    await expect(plan).toContainText(`Access until ${fmt(end)}`);

    // Pro, past due
    s = await setSubscription(request, token, { cancel_at_period_end: false, status: "past_due" });
    expect(s.tier).toBe("pro");
    dialog = await openPricing(page);
    await expect(dialog.getByText(/last payment didn’t go through/)).toBeVisible();
    const update = dialog.getByRole("button", { name: "Update payment" });
    await expect(update).toBeEnabled();
    // The portal can't open locally (no Polar token): the member gets a message, not a crash.
    const [portal] = await Promise.all([page.waitForResponse((r) => r.url().includes("/billing/portal")), update.click()]);
    expect(portal.ok()).toBeFalsy();
    await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
    await expect(update).toBeEnabled();
    plan = await openBilling(page);
    await expect(plan).toContainText("Past due");
    await expect(plan).not.toContainText("You have full access");
    // The settings hub card should not promise full access while payment is failing.
    await page.goto("/settings");
    await expect.soft(page.getByRole("region", { name: "Your plan" }), "hub card while past due").not.toContainText("You have full access");
    // Locally there is no Polar token, so the portal and the Polar account details
    // answer 503 ("Payments are unavailable right now"). Anything else is a problem.
    expect(watch.problems.filter((p) => !p.includes("/billing/portal") && !p.includes("/billing/account"))).toEqual([]);
  });

  test("an App Store plan shows Pro and points to the App Store, not Polar", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { token } = await readyMember(page, request, "price-apple");
    const end = new Date(Date.now() + 20 * DAY);
    const s = await setSubscription(request, token, {
      ...proPolar(end),
      payment_provider: "apple",
      provider_subscription_id: "2000000000000001",
    });
    expect(s.tier).toBe("pro");
    expect(s.can_manage_subscription).toBe(false);

    const dialog = await openPricing(page);
    await expect(dialog.getByRole("button", { name: "Current plan" })).toBeDisabled();
    // Nothing on the web may open Polar for a store subscription.
    await expect(dialog.locator("main").getByRole("button", { name: /Manage plan|Update payment|Cancel plan|Upgrade|Switch to monthly|Subscribe|trial/i })).toHaveCount(0);
    await expect(dialog.getByRole("button", { name: "Downgrade to free" })).toBeDisabled();
    await page.screenshot({ path: `${SHOTS}/apple-pricing.png` });
    // Interval toggle should be locked for a store plan.
    const annual = dialog.getByRole("radio", { name: "Annual" }).or(dialog.getByRole("button", { name: "Annual" }));
    if (await annual.count()) await expect(annual).toBeDisabled();

    const plan = await openBilling(page);
    await expect(plan).toContainText("You’re on Memento Pro");
    await page.screenshot({ path: `${SHOTS}/apple-billing.png` });
    watch.assertClean();
    // The member must be told to manage it in the App Store.
    await expect(page.getByText(/App Store/i).first(), "billing should point to the App Store").toBeVisible({ timeout: 5_000 });
    await openPricing(page);
    await expect(page.getByRole("dialog").locator("main").getByText(/App Store/i).first(), "pricing should point to the App Store").toBeVisible({ timeout: 5_000 });
  });
});

// ---------------------------------------------------------------------------
// 5. Themes
// ---------------------------------------------------------------------------

function luminance([r, g, b]: number[]) {
  const c = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a: number[], b: number[]) => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

/** Text colour of the element against what is actually painted behind it. */
async function measureContrast(el: import("@playwright/test").Locator) {
  await expect(el).toBeVisible();
  const color = await el.evaluate((n) => getComputedStyle(n).color);
  const fg = color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
  // Hide the text (and its children) and photograph what's behind it.
  await el.evaluate((n) => {
    (n as HTMLElement).dataset.e2eColor = (n as HTMLElement).style.color;
    n.querySelectorAll<HTMLElement>("*").forEach((c) => (c.style.visibility = "hidden"));
    (n as HTMLElement).style.color = "transparent";
  });
  const png = PNG.sync.read(await el.screenshot({ animations: "disabled" }));
  await el.evaluate((n) => {
    (n as HTMLElement).style.color = (n as HTMLElement).dataset.e2eColor ?? "";
    n.querySelectorAll<HTMLElement>("*").forEach((c) => (c.style.visibility = ""));
  });
  let r = 0, g = 0, b = 0;
  const px = png.width * png.height;
  for (let i = 0; i < png.data.length; i += 4) {
    r += png.data[i];
    g += png.data[i + 1];
    b += png.data[i + 2];
  }
  const bg = [r / px, g / px, b / px];
  return { fg, bg, ratio: contrast(fg, bg) };
}

const THEMES = [
  { label: "Light sky", value: "light-sky", scheme: "light" as const },
  { label: "Dark", value: "dark", scheme: "dark" as const },
  { label: "Deep sky", value: "deep-sky", scheme: "dark" as const },
  { label: "System", value: "system", scheme: "light" as const },
  { label: "System", value: "system", scheme: "dark" as const },
];

test.describe("themes", () => {
  test("each theme keeps key pages readable", async ({ page, request }) => {
    test.setTimeout(180_000);
    const watch = watchForBreakage(page);
    await readyMember(page, request, "themes");
    // The menu offers exactly these.
    await page.goto("/overview");
    // The theme lives in Quick tools.
    await page.getByRole("button", { name: "Quick tools" }).click();
    await page.getByRole("button", { name: /^Theme: / }).click();
    const offered = await page.getByRole("menuitemradio").allInnerTexts();
    expect(offered.map((t) => t.trim())).toEqual(["Light sky", "Dark", "Deep sky", "System"]);
    await page.keyboard.press("Escape");

    const results: string[] = [];
    for (const theme of THEMES) {
      await page.emulateMedia({ colorScheme: theme.scheme });
      await page.goto("/overview");
      await page.getByRole("button", { name: "Quick tools" }).click();
      await page.getByRole("button", { name: /^Theme: / }).click();
      await page.getByRole("menuitemradio", { name: theme.label }).click();
      expect(await page.evaluate(() => localStorage.getItem("memento:theme"))).toBe(theme.value);
      const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"));
      expect(isDark, `${theme.value}/${theme.scheme} resolved scheme`).toBe(theme.scheme === "dark");

      for (const [path, text] of [
        ["/overview", GREETING],
        ["/settings", "People & Groups"],
        ["/stories", "No stories yet"],
        ["/settings/billing", "Recent invoices"],
      ] as const) {
        await page.goto(path);
        const target = page.getByText(text).first();
        await expect(target).toBeVisible();
        await page.waitForTimeout(1200); // entrance animations
        const m = await measureContrast(target);
        results.push(`${theme.value}/${theme.scheme} ${path} fg=${m.fg} bg=${m.bg.map(Math.round)} ratio=${m.ratio.toFixed(2)}`);
        await page.screenshot({ path: `${SHOTS}/theme-${theme.value}-${theme.scheme}${path.replace(/\//g, "_")}.png` });
        expect.soft(m.ratio, `${theme.value}/${theme.scheme} ${path} contrast`).toBeGreaterThanOrEqual(3);
      }
      // Theme survives a reload.
      await page.reload();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.classList.contains("dark")), {
          message: `${theme.value}/${theme.scheme} after reload`,
        })
        .toBe(theme.scheme === "dark");
    }
    test.info().annotations.push({ type: "contrast", description: results.join("\n") });
    watch.assertClean();
  });

  test("the phone account sheet switches theme @mobile", async ({ page, request }) => {
    test.skip((page.viewportSize()?.width ?? 1280) >= 768, "phone-only sheet");
    await readyMember(page, request, "themes-phone");
    await page.goto("/overview");
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await page.getByRole("button", { name: /Ada\s+(Free|Pro)$/ }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("Appearance", { exact: true })).toBeVisible();
    await sheet.getByRole("radio", { name: "Light sky" }).click();
    await expect(sheet.getByRole("radio", { name: "Light sky" })).toHaveAttribute("aria-checked", "true");
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(false);
    await sheet.getByRole("radio", { name: "Dark" }).click();
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// 6. Session expiry
// ---------------------------------------------------------------------------

async function clickNav(page: Page, name: string) {
  const isPhone = (page.viewportSize()?.width ?? 1280) < 768;
  if (isPhone) {
    await page.goto(name === "My Stories" ? "/stories" : "/insights");
    return;
  }
  // Sidebar entries are buttons, not links.
  await page.getByRole("button", { name, exact: true }).or(page.getByRole("link", { name, exact: true })).first().click();
}

async function reLoginAndReturn(page: Page, account: Account, path: RegExp) {
  await page.getByLabel(/email/i).first().fill(account.email);
  await page.getByLabel(/password/i).first().fill(account.password);
  await page.getByRole("button", { name: /^(log ?in|sign ?in|continue)$/i }).first().click();
  await expect(page).toHaveURL(path, { timeout: 20_000 });
}

test.describe("session expiry", () => {
  test("clearing storage while on a page sends the member to login, then back @mobile", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await readyMember(page, request, "expire-local");
    await page.goto("/overview");
    await expect(page.getByText(GREETING)).toBeVisible();
    await page.context().clearCookies();
    await page.evaluate(() => {
      localStorage.clear();
      sessionStorage.clear();
    });
    await clickNav(page, "My Stories");
    await expect(page).toHaveURL(/\/login\?redirect=/, { timeout: 15_000 });
    await expect(page.getByLabel(/email/i).first()).toBeVisible();
    await reLoginAndReturn(page, account, /\/stories$/);
    watch.assertClean();
  });

  test("a session revoked on the server sends the member to login on the next action", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await readyMember(page, request, "expire-server");
    await page.goto("/insights");
    await expect(page.getByText("My insights")).toBeVisible();
    const auth = JSON.parse((await page.evaluate(() => localStorage.getItem("memento:auth"))) ?? "{}");
    expect(auth.access_token).toBeTruthy();
    const res = await request.delete(`${(await import("./support")).API}/auth/logout`, {
      headers: { Authorization: `Bearer ${auth.access_token}` },
      data: { refresh_token: auth.refresh_token },
    });
    expect(res.status()).toBeLessThan(300);
    // The page may notice on its own (a background request gets 401); otherwise act.
    await page.waitForTimeout(1500);
    const returnTo = /\/login/.test(page.url()) ? /\/insights$/ : /\/stories$/;
    if (!/\/login/.test(page.url())) await clickNav(page, "My Stories");
    await expect(page).toHaveURL(/\/login\?redirect=/, { timeout: 15_000 });
    await expect(page.getByLabel(/email/i).first()).toBeVisible();
    await reLoginAndReturn(page, account, returnTo);
    watch.assertClean();
  });
});
