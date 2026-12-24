// Live end-to-end tests for chatting with your Memento, people/connections
// and time capsules, against the real local API, worker, AI providers and
// Mailpit. Chat calls real AI providers, so keep the number of sends small.
import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import {
  api,
  apiLogin,
  completeOnboarding,
  createVerifiedAccount,
  firstLink,
  loginInBrowser,
  readyMember,
  waitForMail,
  watchForBreakage,
  type Account,
} from "./support";

const SHOTS = "test-results/live-chat/shots";

// ---------------------------------------------------------------- helpers

function composer(page: Page) {
  return page.getByPlaceholder("Type text here...");
}

/** The composer's send button only appears once there is text. */
function sendButton(page: Page) {
  return page.getByRole("button", { name: "Send", exact: true });
}

async function sendChat(page: Page, text: string) {
  await composer(page).fill(text);
  await sendButton(page).click();
}

/** The member's own bubble, then a reply from their Memento after it. */
async function expectReplyAfter(page: Page, text: string, timeout = 60_000) {
  const mine = page.getByText(text, { exact: true }).last();
  await expect(mine).toBeVisible();
  // Every finished bubble gets a "Reply to message" action; mine plus the reply = 2+.
  await expect
    .poll(async () => page.getByRole("button", { name: "Reply to message" }).count(), { timeout })
    .toBeGreaterThanOrEqual(2);
}

function toast(page: Page) {
  return page.locator("[data-sonner-toast]");
}

async function openPeople(page: Page) {
  await page.goto("/chat?people=1");
  await expect(page.getByRole("dialog", { name: "Chat spaces" })).toBeVisible();
}

async function fillInvite(page: Page, invite: { name: string; email: string; relationship?: string }) {
  await page.getByRole("button", { name: "Invite people" }).click();
  const dialog = page.getByRole("dialog", { name: "Invite person" });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Name").fill(invite.name);
  await dialog.getByLabel("Email address").fill(invite.email);
  await dialog.getByLabel("Relationship").fill(invite.relationship ?? "Friend");
  return dialog;
}

async function inviteViaUi(page: Page, invite: { name: string; email: string; relationship?: string }) {
  await openPeople(page);
  const dialog = await fillInvite(page, invite);
  await dialog.getByRole("button", { name: "Send invite" }).click();
  return dialog;
}

async function userId(request: APIRequestContext, token: string): Promise<string> {
  const res = await api(request, "get", "/users/profile", { token });
  expect(res.status).toBe(200);
  return String(res.body.data._id ?? res.body.data.id);
}

/** A second, already onboarded member who is not logged in anywhere yet. */
async function member(request: APIRequestContext, tag: string, names: { firstName: string; lastName: string }) {
  const account = await createVerifiedAccount(request, tag, names);
  const token = await apiLogin(request, account);
  await completeOnboarding(request, token);
  return { account, token };
}

async function loggedInContext(browser: Browser, account: Account) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await loginInBrowser(page, account);
  return { context, page };
}


/**
 * Chat spaces' per-person menu ("Options for X"). Its dropdown renders under the
 * dialog overlay (dropdown z-50 vs FormDialog overlay z-[115]), so items cannot
 * be clicked. Records that as a soft failure and reports whether it worked.
 */
async function chatSpacesMenu(page: Page, person: string, item: string): Promise<boolean> {
  await openPeople(page);
  await page.getByRole("button", { name: `Options for ${person}` }).click();
  const ok = await page
    .getByRole("menuitem", { name: item })
    .click({ timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  expect.soft(ok, `Chat spaces menu item "${item}" is clickable`).toBe(true);
  if (!ok) await page.keyboard.press("Escape");
  return ok;
}

/** Settings > People & Groups > Options for X > Remove > Remove. */
async function removeInSettings(page: Page, person: string) {
  await page.goto("/settings");
  await page.getByText("People & Groups").first().click();
  await page.getByRole("button", { name: `Options for ${person}` }).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await expect(page.getByText("Are you sure you want to remove this connection?")).toBeVisible();
  await page.getByRole("button", { name: "Remove", exact: true }).last().click();
  await expect(page.getByRole("button", { name: `Options for ${person}` })).toHaveCount(0, { timeout: 10_000 });
}

function inFuture(ms: number) {
  return new Date(Date.now() + ms).toISOString();
}
const DAY = 24 * 60 * 60 * 1000;

// The dev server mounts the agentation annotation toolbar (dev-only), whose
// floating button covers the composer's Send button at phone size. Hide it.
test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    const hide = () => {
      if (document.getElementById("e2e-hide-agentation")) return;
      const style = document.createElement("style");
      style.id = "e2e-hide-agentation";
      style.textContent = "[data-agentation-root]{display:none!important}";
      document.documentElement.appendChild(style);
    };
    if (document.documentElement) hide();
    else document.addEventListener("DOMContentLoaded", hide);
  });
});

// =================================================================== chat

test.describe("chat with your Memento", () => {
  test("start a conversation, get a reply, find it again after reload, and continue it @mobile", async ({ page, request }) => {
    test.setTimeout(180_000);
    const watch = watchForBreakage(page);
    await readyMember(page, request, "chat-main");

    await page.goto("/chat");
    await expect(page).toHaveURL(/\/chat\/new/);
    await expect(page.getByText("What shall we talk about?")).toBeVisible();

    const first = "My grandmother baked bread by the sea every Sunday morning.";
    await sendChat(page, first);
    await expect(page).toHaveURL(/\/chat\/[a-f0-9]{24}/, { timeout: 60_000 });
    await expectReplyAfter(page, first);
    const conversationUrl = page.url();

    // Survives a reload.
    await page.reload();
    await expect(page.getByText(first, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reply to message" })).toHaveCount(2);

    // "History": /chat brings the member back to the same conversation.
    await page.goto("/overview");
    await page.goto("/chat");
    await expect(page).toHaveURL(conversationUrl);
    await expect(page.getByText(first, { exact: true })).toBeVisible();

    // A second message continues the same conversation.
    const second = "She always sang while the dough was rising.";
    await sendChat(page, second);
    await expect.poll(async () => page.getByRole("button", { name: "Reply to message" }).count(), { timeout: 60_000 }).toBeGreaterThanOrEqual(4);
    await expect(page).toHaveURL(conversationUrl);
    await page.reload();
    await expect(page.getByText(first, { exact: true })).toBeVisible();
    await expect(page.getByText(second, { exact: true })).toBeVisible();
    watch.assertClean();
  });

  test("an empty or whitespace-only message cannot be sent", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    await readyMember(page, request, "chat-empty");
    let chatCalls = 0;
    page.on("request", (r) => {
      if (/\/ai\/(conversation\/new|prompt)$/.test(r.url())) chatCalls += 1;
    });
    await page.goto("/chat/new");
    await expect(composer(page)).toBeVisible();
    await expect(sendButton(page)).toHaveCount(0);
    await composer(page).fill("   \n   ");
    if (await sendButton(page).count()) {
      await expect(sendButton(page)).toBeDisabled();
    }
    await composer(page).press("Enter");
    await page.waitForTimeout(1500);
    expect(chatCalls).toBe(0);
    await expect(page).toHaveURL(/\/chat\/new/);
    watch.assertClean();
  });

  test("a very long (8,000 character) message is sent and answered", async ({ page, request }) => {
    test.setTimeout(150_000);
    const watch = watchForBreakage(page);
    await readyMember(page, request, "chat-long");
    await page.goto("/chat/new");
    const sentence = "We walked along the harbour wall and counted the fishing boats. ";
    const long = sentence.repeat(Math.ceil(8000 / sentence.length)).slice(0, 8000);
    const startStatus = page.waitForResponse((r) => r.url().endsWith("/ai/conversation/new"), { timeout: 90_000 });
    await composer(page).fill(long);
    await sendButton(page).click();
    const res = await startStatus;
    expect(res.status(), await res.text()).toBe(200);
    await expect(page).toHaveURL(/\/chat\/[a-f0-9]{24}/, { timeout: 60_000 });
    await expect.poll(async () => page.getByRole("button", { name: "Reply to message" }).count(), { timeout: 60_000 }).toBeGreaterThanOrEqual(2);
    await page.screenshot({ path: `${SHOTS}/chat-long.png` });
    watch.assertClean();
  });

  test("sending twice quickly starts only one conversation and shows the message once", async ({ page, request }) => {
    test.setTimeout(150_000);
    const watch = watchForBreakage(page);
    await readyMember(page, request, "chat-double");
    const starts: string[] = [];
    page.on("request", (r) => {
      if (r.url().endsWith("/ai/conversation/new")) starts.push(r.url());
    });
    await page.goto("/chat/new");
    const text = "The lighthouse keeper waved at us every evening.";
    await composer(page).fill(text);
    await composer(page).press("Enter");
    await composer(page).press("Enter");
    await sendButton(page).click({ timeout: 1000 }).catch(() => undefined);
    await expect(page).toHaveURL(/\/chat\/[a-f0-9]{24}/, { timeout: 60_000 });
    await expectReplyAfter(page, text);
    expect(starts).toHaveLength(1);
    await expect(page.getByText(text, { exact: true })).toHaveCount(1);
    await page.reload();
    await expect(page.getByText(text, { exact: true })).toHaveCount(1);
    watch.assertClean();
  });

  test("leaving mid-reply and coming back keeps the message and its reply; rename and delete conversation from switcher", async ({ page, request }) => {
    test.setTimeout(180_000);
    const watch = watchForBreakage(page);
    await readyMember(page, request, "chat-leave");

    // Start the conversation first, so the second message streams.
    await page.goto("/chat/new");
    const first = "My first bicycle was a red one from my uncle.";
    await sendChat(page, first);
    await expect(page).toHaveURL(/\/chat\/[a-f0-9]{24}/, { timeout: 60_000 });
    await expectReplyAfter(page, first);
    const conversationUrl = page.url();

    const second = "I crashed it into the neighbour's hedge on the first day.";
    const streamStarted = page.waitForRequest((r) => r.url().endsWith("/ai/prompt"));
    await sendChat(page, second);
    await streamStarted;
    await page.getByRole("button", { name: "Overview", exact: true }).first().click();
    await expect(page).toHaveURL(/\/overview/);
    await page.waitForTimeout(15_000); // let the server finish the reply

    await page.goto("/chat");
    await expect(page).toHaveURL(conversationUrl);
    await expect(page.getByText(second, { exact: true })).toBeVisible();
    // The reply finished on the server is there too (4 finished bubbles).
    await expect.poll(async () => page.getByRole("button", { name: "Reply to message" }).count(), { timeout: 30_000 }).toBeGreaterThanOrEqual(4);

    // Rename the conversation via the chat switcher.
    await page.getByRole("button", { name: "Change Memento" }).click();
    await page.getByRole("button", { name: "My Memento options" }).click();
    await page.getByRole("menuitem", { name: "Rename" }).click();
    await page.getByPlaceholder("Conversation name").fill("My renamed chat");
    await page.getByRole("button", { name: "Rename", exact: true }).click();
    await expect(page.getByText("Conversation renamed")).toBeVisible({ timeout: 10_000 });

    // Delete the conversation via the chat switcher.
    await page.getByRole("button", { name: "Change Memento" }).click();
    await page.getByRole("button", { name: "My Memento options" }).click();
    await page.getByRole("menuitem", { name: "Delete conversation" }).click();
    await page.getByRole("button", { name: "Delete conversation", exact: true }).click();
    await expect(page.getByText("Conversation deleted")).toBeVisible({ timeout: 10_000 });
    await expect(page).toHaveURL(/\/chat\/new/, { timeout: 10_000 });
    watch.assertClean();
  });

  test("a failed send shows a friendly error and a retry, not a blank screen", async ({ page, request }) => {
    await readyMember(page, request, "chat-500");
    await page.route("**/ai/conversation/new", (route) =>
      route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ success: false, message: "Internal server error" }) }),
    );
    await page.goto("/chat/new");
    const text = "This one will not go through.";
    await sendChat(page, text);
    await expect(page.getByText(text, { exact: true })).toBeVisible();
    await expect(page.getByText("Couldn't send.")).toBeVisible();
    await expect(page.getByRole("button", { name: /retry/i }).first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/chat-500.png` });
    // Whatever the toast says, it must not leak raw server wording.
    const toasts = await toast(page).allInnerTexts();
    for (const t of toasts) expect.soft(t, "error toast copy").not.toMatch(/internal server error|status code|undefined|\bnull\b/i);
    await expect(composer(page)).toBeVisible();
  });
});

// ================================================================= people

test.describe("people and connections", () => {
  test("invite a person by email; they accept from the email and both sides see the connection @mobile", async ({ page, request, browser }) => {
    test.setTimeout(180_000);
    const watch = watchForBreakage(page);
    const grace = await member(request, "people-grace", { firstName: "Grace", lastName: "Hopper" });
    const ada = await readyMember(page, request, "people-ada");
    const started = Date.now() - 1000;

    await inviteViaUi(page, { name: "Grace", email: grace.account.email, relationship: "Friend" });
    await expect(page.getByRole("dialog", { name: "Invite person" })).toBeHidden();
    await openPeople(page);
    const pendingRow = page.getByRole("dialog", { name: "Chat spaces" }).getByText("Grace");
    await expect(pendingRow).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Chat spaces" }).getByText("Pending")).toBeVisible();

    const mail = await waitForMail(request, grace.account.email, /invited you to connect/i, { after: started });
    expect(mail.subject).toMatch(/Ada Lovelace invited you to connect on Memento/);
    expect(mail.text).not.toMatch(/beneficiar|AI twin/i);
    const link = firstLink(mail.text, "/accept-invite/");

    const g = await loggedInContext(browser, grace.account);
    const gWatch = watchForBreakage(g.page);
    await g.page.goto(new URL(link).pathname);
    await expect(g.page.getByText(/Join\s+Ada\s+on Memento/i)).toBeVisible();
    await expect(g.page.getByText(grace.account.email)).toBeVisible();
    await g.page.getByRole("button", { name: "Accept invite" }).click();
    const accepted = toast(g.page).first();
    await expect(accepted).toBeVisible();
    // The success message should talk about the acceptance, not an internal fetch.
    expect.soft(await accepted.innerText(), "accept toast copy").not.toMatch(/retrieved/i);
    await g.page.screenshot({ path: `${SHOTS}/invite-accepted.png` });

    // Grace sees Ada as a connection.
    await openPeople(g.page);
    await expect(g.page.getByRole("dialog", { name: "Chat spaces" }).getByText(/Ada/)).toBeVisible();

    // Ada sees Grace as a connection, no longer pending.
    await openPeople(page);
    const spaces = page.getByRole("dialog", { name: "Chat spaces" });
    await expect(spaces.getByRole("button", { name: "Options for Grace" })).toBeVisible();
    await expect(spaces.getByText("Pending")).toHaveCount(0);

    // Ada is told by email.
    const told = await waitForMail(request, ada.account.email, /accepted your invite/i, { after: started }).catch(() => null);
    expect.soft(told, "inviter gets an 'accepted your invite' email").not.toBeNull();

    gWatch.assertClean();
    watch.assertClean();
    await g.context.close();
  });

  test("inviting yourself, an invalid email, and the same email twice are refused clearly", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await readyMember(page, request, "people-edge");

    // Invalid email: the form says so and will not submit.
    await openPeople(page);
    let dialog = await fillInvite(page, { name: "Nobody", email: "not-an-email" });
    await dialog.getByLabel("Name").click(); // blur the email field
    await expect(dialog.getByText("Invalid email address")).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Send invite" })).toBeDisabled();
    await page.keyboard.press("Escape");

    // Yourself.
    dialog = await inviteViaUi(page, { name: "Me", email: account.email.toUpperCase() });
    await expect(toast(page).filter({ hasText: "You can't add yourself as a connection" })).toBeVisible();
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");

    // The same email twice.
    const other = `twice-${Date.now()}@e2e.local`;
    await inviteViaUi(page, { name: "Twice", email: other });
    await expect(page.getByRole("dialog", { name: "Invite person" })).toBeHidden();
    dialog = await inviteViaUi(page, { name: "Twice again", email: other.toUpperCase() });
    await expect(toast(page).filter({ hasText: "This person has already been invited" })).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/invite-twice.png` });
    watch.assertClean();
  });

  test("a free member's third invite is refused with an upgrade message", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    await readyMember(page, request, "people-limit");
    for (const n of [1, 2]) {
      await inviteViaUi(page, { name: `Friend ${n}`, email: `limit-${n}-${Date.now()}@e2e.local` });
      await expect(page.getByRole("dialog", { name: "Invite person" })).toBeHidden();
    }
    await openPeople(page);
    await page.getByRole("button", { name: "Invite people" }).click();
    // Either the button opens the upgrade prompt, or the form's submit is refused with it.
    const upgrade = page.getByText("Add more people with Pro");
    const form = page.getByRole("dialog", { name: "Invite person" });
    await expect(upgrade.or(form)).toBeVisible();
    if (await form.isVisible()) {
      await form.getByLabel("Name").fill("Friend 3");
      await form.getByLabel("Email address").fill(`limit-3-${Date.now()}@e2e.local`);
      await form.getByLabel("Relationship").fill("Friend");
      await form.getByRole("button", { name: "Send invite" }).click();
    }
    await expect(upgrade).toBeVisible();
    await expect(page.getByText(/up to 2 connections/i)).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/invite-limit.png` });
    watch.assertClean();
  });

  test("a removed connection can be invited again and reconnect", async ({ page, request, browser }) => {
    test.setTimeout(180_000);
    const watch = watchForBreakage(page);
    const grace = await member(request, "people-re-grace", { firstName: "Grace", lastName: "Hopper" });
    const ada = await readyMember(page, request, "people-re-ada");

    // Connect them quickly through the API.
    let started = Date.now() - 1000;
    const invited = await api(request, "post", "/beneficiaries", {
      token: ada.token,
      data: { email: grace.account.email, name: "Grace", relationship: "Friend", access_scope: "shared_only" },
    });
    expect(invited.status, JSON.stringify(invited.body)).toBeLessThan(300);
    const accept = await api(request, "post", "/beneficiaries/invite/accept", { data: { invite_id: invited.body.data._id } });
    expect(accept.status, JSON.stringify(accept.body)).toBe(200);

    // Remove through the UI.
    if (await chatSpacesMenu(page, "Grace", "Remove connection")) {
      await page.getByRole("button", { name: "Confirm removal" }).click();
      await expect(toast(page).filter({ hasText: "Connection removed." })).toBeVisible();
    } else {
      await removeInSettings(page, "Grace");
    }
    await openPeople(page);
    await expect(page.getByRole("button", { name: "Options for Grace" })).toHaveCount(0);
    // The removal reaches Grace too: Ada is no longer among her connections.
    const graceSide = await api(request, "get", "/people", { token: grace.token });
    expect.soft(JSON.stringify(graceSide.body.data.connections), "removed connection still listed on the other side").not.toMatch(/Ada/);

    // Invite again through the UI.
    started = Date.now() - 1000;
    await inviteViaUi(page, { name: "Grace", email: grace.account.email });
    await expect(page.getByRole("dialog", { name: "Invite person" })).toBeHidden();
    const mail = await waitForMail(request, grace.account.email, /invited you to connect/i, { after: started });
    const link = firstLink(mail.text, "/accept-invite/");

    const g = await loggedInContext(browser, grace.account);
    await g.page.goto(new URL(link).pathname);
    await g.page.getByRole("button", { name: "Accept invite" }).click();
    await expect(toast(g.page).first()).toBeVisible();
    await openPeople(g.page);
    await expect(g.page.getByRole("dialog", { name: "Chat spaces" }).getByText(/Ada/)).toBeVisible();
    await openPeople(page);
    await expect(page.getByRole("button", { name: "Options for Grace" })).toBeVisible();
    watch.assertClean();
    await g.context.close();
  });

  test("an invite opened by the wrong logged-in account names the invited email and does not connect that account", async ({ page, request, browser }) => {
    test.setTimeout(150_000);
    const grace = await member(request, "people-wrong-grace", { firstName: "Grace", lastName: "Hopper" });
    const alan = await member(request, "people-wrong-alan", { firstName: "Alan", lastName: "Turing" });
    await readyMember(page, request, "people-wrong-ada");
    const started = Date.now() - 1000;
    await inviteViaUi(page, { name: "Grace", email: grace.account.email });
    const link = firstLink((await waitForMail(request, grace.account.email, /invited you/i, { after: started })).text, "/accept-invite/");

    const a = await loggedInContext(browser, alan.account);
    const aWatch = watchForBreakage(a.page);
    await a.page.goto(new URL(link).pathname);
    await expect(a.page.getByText(grace.account.email)).toBeVisible();
    await a.page.screenshot({ path: `${SHOTS}/invite-wrong-account.png` });
    // The page should warn that the invite is for someone else instead of
    // offering Alan a one-click accept on Grace's behalf.
    await expect
      .soft(a.page.getByText(/signed in as|logged in as|different account|not you/i), "wrong-account warning")
      .toBeVisible({ timeout: 3000 });
    if (await a.page.getByRole("button", { name: "Accept invite" }).isEnabled()) {
      await a.page.getByRole("button", { name: "Accept invite" }).click();
      await a.page.waitForTimeout(2000);
    }
    const alanPeople = await api(request, "get", "/people", { token: alan.token });
    expect(JSON.stringify(alanPeople.body.data.connections)).not.toMatch(/Ada/);
    // Alan's click must not have accepted the invite on Grace's behalf.
    const gracePeople = await api(request, "get", "/people", { token: grace.token });
    expect.soft(JSON.stringify(gracePeople.body.data.connections), "invite accepted for Grace by another account").not.toMatch(/Ada/);
    aWatch.assertClean();
    await a.context.close();
  });

  test("a cancelled or unknown invitation link shows 'not available', not a server error", async ({ page, request, browser }) => {
    const watch = watchForBreakage(page);
    // Ada invites Grace from the web, then cancels the invite.
    await readyMember(page, request, "people-cancel-ada");
    const grace = `cancelled-${Date.now()}@e2e.local`;
    const started = Date.now() - 1000;
    await inviteViaUi(page, { name: "Grace", email: grace });
    const link = firstLink((await waitForMail(request, grace, /invited you/i, { after: started })).text, "/accept-invite/");
    if (await chatSpacesMenu(page, "Grace", "Cancel invite")) {
      await page.getByRole("button", { name: "Cancel invitation", exact: true }).click();
      await expect(page.getByRole("button", { name: "Options for Grace" })).toHaveCount(0, { timeout: 10_000 });
    } else {
      await removeInSettings(page, "Grace");
    }
    watch.assertClean();

    // Grace opens the email link afterwards (signed out).
    const ctx = await browser.newContext();
    const gp = await ctx.newPage();
    const gWatch = watchForBreakage(gp);
    await gp.goto(new URL(link).pathname);
    await gp.waitForTimeout(3000);
    await gp.screenshot({ path: `${SHOTS}/invite-cancelled.png` });
    await expect(gp.getByText("This invitation isn’t available")).toBeVisible();
    await gp.goto("/accept-invite/0123456789abcdef01234567");
    await expect(gp.getByText("This invitation isn’t available")).toBeVisible();
    gWatch.assertClean();
    await ctx.close();
  });
});

// =============================================================== capsules

test.describe("time capsules", () => {
  test("capsule creation is not offered on web (/capsule goes to the overview)", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    await readyMember(page, request, "capsule-ui");
    await page.goto("/capsule");
    await expect(page).toHaveURL(/\/overview/);
    await page.getByRole("button", { name: "Quick tools" }).click().catch(() => undefined);
    await expect(page.getByText(/time capsule/i)).toHaveCount(0);
    watch.assertClean();
  });

  test("draft, schedule, edit, pause and resume a capsule, with refused edge cases (API)", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "capsule-life");
    const to = `capsule-to-${Date.now()}@e2e.local`;

    // Draft with no recipient and no message is allowed.
    const draft = await api(request, "post", "/capsule", { token, data: { status: "draft", title: "For later" } });
    expect(draft.status, JSON.stringify(draft.body)).toBeLessThan(300);
    expect(draft.body.data.status).toBe("draft");
    const id = draft.body.data._id;

    // Scheduling it while empty is refused with a clear reason.
    const tooEarly = await api(request, "post", `/capsule/${id}/schedule`, { token });
    expect(tooEarly.status).toBe(400);
    expect(tooEarly.body.message).toMatch(/title and body are required/i);

    // Edge cases on create.
    const base = { title: "Hello", body: "A note for the future.", recipients: [to] };
    const past = await api(request, "post", "/capsule", { token, data: { ...base, status: "scheduled", schedule_date: inFuture(-DAY) } });
    expect(past.status).toBe(400);
    expect(past.body.message).toMatch(/future reveal date/i);
    const noRecipient = await api(request, "post", "/capsule", { token, data: { ...base, recipients: [], status: "scheduled", schedule_date: inFuture(3 * DAY) } });
    expect(noRecipient.status).toBe(400);
    expect(noRecipient.body.message).toMatch(/recipient/i);
    const emptyBody = await api(request, "post", "/capsule", { token, data: { ...base, body: "   ", status: "scheduled", schedule_date: inFuture(3 * DAY) } });
    expect(emptyBody.status).toBe(400);
    const tooFar = await api(request, "post", "/capsule", { token, data: { ...base, status: "scheduled", schedule_date: inFuture(220 * DAY) } });
    expect(tooFar.status).toBeGreaterThanOrEqual(400);
    expect(tooFar.status).toBeLessThan(500);
    expect(JSON.stringify(tooFar.body)).toMatch(/6 months/i);

    // Fill in the draft and schedule it.
    const filled = await api(request, "put", `/capsule/${id}`, { token, data: { body: "Open this on a sunny day.", recipients: [to], schedule_date: inFuture(3 * DAY) } });
    expect(filled.status, JSON.stringify(filled.body)).toBe(200);
    expect(filled.body.data.status).toBe("scheduled");

    // Edit while scheduled.
    const edited = await api(request, "put", `/capsule/${id}`, { token, data: { title: "For a sunny day" } });
    expect(edited.status).toBe(200);
    expect(edited.body.data.title).toBe("For a sunny day");
    expect(edited.body.data.status).toBe("scheduled");

    // Pause and resume.
    const paused = await api(request, "put", `/capsule/${id}`, { token, data: { status: "pause" } });
    expect(paused.status).toBe(200);
    expect(paused.body.data.status).toBe("pause");
    let stats = await api(request, "get", "/capsule/stats", { token });
    expect(stats.body.data.paused_count).toBe(1);
    expect(stats.body.data.scheduled_count).toBe(0);
    const resumed = await api(request, "put", `/capsule/${id}`, { token, data: { status: "scheduled" } });
    expect(resumed.status).toBe(200);
    expect(resumed.body.data.status).toBe("scheduled");

    // Free plan: up to 5 scheduled timed messages; the 6th is refused with an upgrade reason.
    for (let i = 2; i <= 5; i++) {
      const ok = await api(request, "post", "/capsule", { token, data: { ...base, title: `Capsule ${i}`, status: "scheduled", schedule_date: inFuture(5 * DAY) } });
      expect(ok.status, JSON.stringify(ok.body)).toBeLessThan(300);
    }
    const sixth = await api(request, "post", "/capsule", { token, data: { ...base, title: "Capsule 6", status: "scheduled", schedule_date: inFuture(5 * DAY) } });
    expect(sixth.status).toBeGreaterThanOrEqual(400);
    expect(sixth.status).toBeLessThan(500);
    stats = await api(request, "get", "/capsule/stats", { token });
    expect(stats.body.data.scheduled_count).toBe(5);
    // A draft still works at the limit.
    const extraDraft = await api(request, "post", "/capsule", { token, data: { ...base, title: "Draft at limit", status: "draft" } });
    expect(extraDraft.status).toBeLessThan(300);
  });

  test("a capsule to a web-invited connection is refused because of its access level", async ({ page, request }) => {
    const grace = await member(request, "capsule-conn-grace", { firstName: "Grace", lastName: "Hopper" });
    const { token } = await readyMember(page, request, "capsule-conn-ada");
    // Exactly what the web's "Invite people" form sends.
    const invited = await api(request, "post", "/beneficiaries", {
      token,
      data: { email: grace.account.email, name: "Grace", relationship: "Friend", groups: [], access_scope: "shared_only" },
    });
    expect(invited.status).toBeLessThan(300);
    await api(request, "post", "/beneficiaries/invite/accept", { data: { invite_id: invited.body.data._id } });
    const res = await api(request, "post", "/capsule", {
      token,
      data: { title: "Hi", body: "For you", recipients: [{ beneficiary_id: invited.body.data._id }], status: "scheduled", schedule_date: inFuture(3 * DAY) },
    });
    // Documents current behaviour: refused with a readable reason, not a 500.
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/can't receive time capsules/i);
  });

  test("a scheduled capsule is delivered by the worker: email, recipient view, and no more edits", async ({ page, request, browser }) => {
    // Time capsules are switched off in the app for now; the member's email link
    // opens a page web doesn't have yet. Turn this back on with capsules.
    test.skip(true, "time capsules are not active yet");
    test.setTimeout(300_000);
    const grace = await member(request, "capsule-dlv-grace", { firstName: "Grace", lastName: "Hopper" });
    const victim = await member(request, "capsule-dlv-victim", { firstName: "Victor", lastName: "Im" });
    const victimId = await userId(request, victim.token);
    const { token } = await readyMember(page, request, "capsule-dlv-ada");
    const external = `capsule-ext-${Date.now()}@e2e.local`;
    const spoofTo = `capsule-spoof-${Date.now()}@e2e.local`;

    // Grace is a full connection who can receive capsules.
    const invited = await api(request, "post", "/beneficiaries", {
      token,
      data: { email: grace.account.email, name: "Grace", relationship: "Friend", access_scope: "capsules_only" },
    });
    expect(invited.status, JSON.stringify(invited.body)).toBeLessThan(300);
    const acc = await api(request, "post", "/beneficiaries/invite/accept", { data: { invite_id: invited.body.data._id } });
    expect(acc.status).toBe(200);

    const started = Date.now() - 1000;
    const title = `Opened at sea ${Date.now()}`;
    const created = await api(request, "post", "/capsule", {
      token,
      data: {
        title,
        body: "Remember the bread by the sea.",
        recipients: [
          { beneficiary_id: invited.body.data._id },
          external,
          // A client-chosen linked_user_id for a plain email recipient.
          { email: spoofTo, linked_user_id: victimId },
        ],
        status: "scheduled",
        schedule_date: inFuture(70_000),
      },
    });
    expect(created.status, JSON.stringify(created.body)).toBeLessThan(300);
    const id = created.body.data._id;

    // Wait for the worker to deliver it.
    await expect
      .poll(async () => (await api(request, "get", `/capsule/${id}`, { token })).body.data.status, { timeout: 200_000, intervals: [5000] })
      .toBe("delivered");

    // An external recipient gets an email and can open it.
    const extMail = await waitForMail(request, external, /time capsule from .* has opened/i, { after: started });
    expect(extMail.subject).toMatch(/Ada Lovelace/);
    expect(extMail.text).not.toMatch(/beneficiar|AI twin/i);
    const extLink = firstLink(extMail.text, "/capsule/view");
    const viewer = await browser.newContext();
    const vp = await viewer.newPage();
    const vWatch = watchForBreakage(vp);
    await vp.goto(extLink);
    await expect(vp.getByRole("heading", { name: title })).toBeVisible();
    await expect(vp.getByText("Remember the bread by the sea.")).toBeVisible();
    await vp.screenshot({ path: `${SHOTS}/capsule-external-view.png` });
    vWatch.assertClean();
    // Opening the same email link again (a second click, another device) gives a
    // friendly "can't be opened" page, not a crash.
    const vp2 = await viewer.newPage();
    await vp2.goto(extLink);
    await expect(vp2.getByRole("heading", { name: /can’t be opened|can't be opened/ }).or(vp2.getByRole("heading", { name: title }))).toBeVisible();
    await vp2.screenshot({ path: `${SHOTS}/capsule-external-second-open.png` });
    await viewer.close();

    // Delivered: the sender can no longer edit, pause or delete-schedule it.
    const edit = await api(request, "put", `/capsule/${id}`, { token, data: { title: "Changed" } });
    expect(edit.status).toBe(400);
    expect(edit.body.message).toMatch(/already been delivered/i);
    const pause = await api(request, "put", `/capsule/${id}`, { token, data: { status: "pause" } });
    expect(pause.status).toBe(400);

    // The member recipient gets an email too.
    const gMail = await waitForMail(request, grace.account.email, /time capsule from .* has opened/i, { after: started });
    const gLink = firstLink(gMail.text, "/time");
    const gReceived = await api(request, "get", "/capsule?status=received", { token: grace.token });
    expect(JSON.stringify(gReceived.body.data)).toContain(title);

    // Spoof check: the victim never connected with Ada, so nothing should land in their account.
    const victimReceived = await api(request, "get", "/capsule?status=received", { token: victim.token });
    expect.soft(JSON.stringify(victimReceived.body.data), "capsule injected into an unrelated member's account via linked_user_id").not.toContain(title);

    // The member's email link opens the capsule on web.
    const g = await loggedInContext(browser, grace.account);
    await g.page.goto(new URL(gLink).pathname);
    await g.page.screenshot({ path: `${SHOTS}/capsule-member-link.png` });
    await expect(g.page.getByText(title)).toBeVisible({ timeout: 10_000 });
    await g.context.close();
  });
});
