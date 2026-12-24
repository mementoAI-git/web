// Authentication and account management, end to end through the real UI
// against the local API, Mailpit and Redis. See support.ts for helpers.
import { createHmac } from "node:crypto";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import {
  API,
  PASSWORD,
  api,
  apiLogin,
  clearRateLimits,
  completeOnboarding,
  createVerifiedAccount,
  firstLink,
  readyMember,
  sixDigitCode,
  uniqueEmail,
  waitForMail,
  watchForBreakage,
  type Account,
} from "./support";

const NEW_PASSWORD = "N3w!Passw0rd#e2e";
// Outside the --output dir, which Playwright wipes at the start of every run.
const SHOTS = "test-results/live-auth-evidence";

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

/** RFC 6238 TOTP (SHA-1, 30 s, 6 digits) from a base32 secret. */
function totp(secret: string, at = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of secret.replace(/=+$/, "").toUpperCase()) {
    const v = alphabet.indexOf(ch);
    if (v < 0) continue;
    bits += v.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 1000 / 30)));
  const hmac = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, "0");
}

/** A TOTP code with at least 5 s left in its window (setup verifies with window 0). */
async function freshTotp(secret: string): Promise<string> {
  const left = 30 - (Math.floor(Date.now() / 1000) % 30);
  if (left < 5) await new Promise((r) => setTimeout(r, (left + 1) * 1000));
  return totp(secret);
}

/** A 6-digit code that is certainly not the current TOTP. */
function wrongTotp(secret: string): string {
  const valid = new Set([-30_000, 0, 30_000].map((d) => totp(secret, Date.now() + d)));
  for (let n = 123456; ; n += 1) if (!valid.has(String(n))) return String(n);
}

/** Types a six-digit code into the split "Digit n of 6" inputs. */
async function enterCode(page: Page, code: string) {
  await page.getByLabel("Digit 1 of 6").fill(code);
  await expect(page.getByLabel("Digit 6 of 6")).toHaveValue(code[5]);
}

async function toast(page: Page, text: RegExp | string) {
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();
}

async function fillLogin(page: Page, email: string, password: string) {
  clearRateLimits();
  // A just-cleared session can trigger the app's own redirect to /login; let it settle.
  await page.goto("/login").catch(() => undefined);
  await page.waitForURL(/\/login/);
  await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => undefined);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

async function clearBrowserSession(page: Page) {
  await page.evaluate(() => localStorage.clear());
  await page.context().clearCookies();
  await page.goto("/login").catch(() => undefined);
  await page.waitForURL(/\/login/);
}

async function loginStatus(request: APIRequestContext, email: string, password: string) {
  clearRateLimits();
  return api(request, "post", "/auth/login", { data: { email, password } });
}

async function newestCode(request: APIRequestContext, email: string, subject: RegExp, after: number) {
  return sixDigitCode((await waitForMail(request, email, subject, { after })).text);
}

/** Registers through the API (no client header, so the email carries a link) without verifying. */
async function registerUnverified(request: APIRequestContext, tag: string): Promise<{ account: Account; link: string }> {
  clearRateLimits();
  const account: Account = { email: uniqueEmail(tag), password: PASSWORD, firstName: "Ada", lastName: "Lovelace" };
  const started = Date.now() - 1000;
  const reg = await api(request, "post", "/auth/register", {
    data: { email: account.email, password: account.password, first_name: "Ada", last_name: "Lovelace" },
  });
  expect(reg.status, JSON.stringify(reg.body)).toBe(200);
  const mail = await waitForMail(request, account.email, /confirm|verif/i, { after: started });
  return { account, link: firstLink(mail.text, "/confirm-email") };
}

async function fillRegister(page: Page, data: { first?: string; last?: string; email: string; password: string }) {
  clearRateLimits();
  await page.goto("/register");
  await page.getByLabel("First name").fill(data.first ?? "Ada");
  await page.getByLabel("Last name").fill(data.last ?? "Lovelace");
  await page.getByLabel("Email").fill(data.email);
  await page.getByLabel("Password", { exact: true }).fill(data.password);
  await page.getByRole("button", { name: "Create account" }).click();
}

/** Opens Settings > Security and turns 2FA on through the setup dialog. Returns the secret. */
async function enable2FA(page: Page): Promise<string> {
  await page.goto("/settings/security");
  await page.getByRole("button", { name: "Setup 2FA" }).click();
  const dialog = page.getByRole("dialog", { name: /two-factor/i });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /enter a setup key/i }).click();
  const secret = await dialog.getByRole("textbox", { name: "Setup key" }).inputValue();
  expect(secret).toMatch(/^[A-Z2-7]+=*$/);
  await dialog.getByLabel(/enter your verification code/i).fill(await freshTotp(secret));
  await dialog.getByRole("button", { name: "Complete setup" }).click();
  return secret;
}

// ---------------------------------------------------------------------------
// 1. Register
// ---------------------------------------------------------------------------

test.describe("register", () => {
  test("@mobile a new member registers, verifies with the emailed code, and logs in again", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const email = uniqueEmail("reg-happy");
    const started = Date.now() - 1000;
    await fillRegister(page, { email, password: PASSWORD });
    await expect(page).toHaveURL(/\/verify-email\?email=/);
    const code = await newestCode(request, email, /verification code/i, started);
    await enterCode(page, code);
    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    // First real login with the password.
    await clearBrowserSession(page);
    await fillLogin(page, email, PASSWORD);
    await expect(page).not.toHaveURL(/\/login|\/verify-email/);
    expect(await page.evaluate(() => localStorage.getItem("memento:auth"))).toContain("access_token");
    watch.assertClean();
  });

  test("registering an email that already exists shows an error and stays on the form", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const existing = await createVerifiedAccount(request, "reg-dup");
    await fillRegister(page, { email: existing.email, password: PASSWORD });
    await toast(page, /already exists/i);
    await expect(page).toHaveURL(/\/register/);
    watch.assertClean();
  });

  test("registering with a different-case email of an existing account is rejected", async ({ page, request }) => {
    const existing = await createVerifiedAccount(request, "reg-dupcase");
    await fillRegister(page, { email: existing.email.toUpperCase(), password: PASSWORD });
    await toast(page, /already exists/i);
    await expect(page).toHaveURL(/\/register/);
  });

  test("an invalid email is caught inline and nothing is sent", async ({ page }) => {
    let registerCalls = 0;
    page.on("request", (r) => {
      if (r.url().startsWith(`${API}/auth/register`)) registerCalls += 1;
    });
    await fillRegister(page, { email: "not-an-email", password: PASSWORD });
    await expect(page.getByText("Invalid email address")).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
    expect(registerCalls).toBe(0);
  });

  test("empty names and weak passwords are caught inline", async ({ page }) => {
    await fillRegister(page, { first: "", last: "", email: uniqueEmail("reg-weak"), password: "abc" });
    await expect(page.getByText("First name is required")).toBeVisible();
    await expect(page.getByText("Last name is required")).toBeVisible();
    // The form shows one message per field (the last failing rule).
    await expect(page.getByText(/^Password must/).first()).toBeVisible();
    await page.getByLabel("Password", { exact: true }).fill("abcdef1!");
    await expect(page.getByText(/uppercase letter/i)).toBeVisible();
    await page.getByLabel("Password", { exact: true }).fill("Abcdefg1");
    await expect(page.getByText(/special character/i)).toBeVisible();
    await expect(page).toHaveURL(/\/register/);
  });

  test("mixed case and surrounding spaces in the email still give one lowercase account", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const lower = uniqueEmail("reg-case");
    const typed = `  ${lower.replace(/^reg-case/, "Reg-Case").toUpperCase().replace("@E2E.LOCAL", "@E2E.Local")}  `;
    const started = Date.now() - 1000;
    await fillRegister(page, { email: typed, password: PASSWORD });
    await expect(page).toHaveURL(/\/verify-email/);
    await enterCode(page, await newestCode(request, lower, /verification code/i, started));
    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page).toHaveURL(/\/onboarding/);

    await clearBrowserSession(page);
    await fillLogin(page, lower, PASSWORD);
    await expect(page).not.toHaveURL(/\/login/);
    await clearBrowserSession(page);
    await fillLogin(page, ` ${lower.toUpperCase()} `, PASSWORD);
    await expect(page).not.toHaveURL(/\/login/);
    watch.assertClean();
  });
});

// ---------------------------------------------------------------------------
// 2. Email verification
// ---------------------------------------------------------------------------

test.describe("email verification", () => {
  test("a wrong verification code is rejected and the right one then works", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const email = uniqueEmail("ver-wrong");
    const started = Date.now() - 1000;
    await fillRegister(page, { email, password: PASSWORD });
    await expect(page).toHaveURL(/\/verify-email/);
    const code = await newestCode(request, email, /verification code/i, started);
    const wrong = code === "000000" ? "111111" : "000000";
    await enterCode(page, wrong);
    await page.getByRole("button", { name: "Verify code" }).click();
    await toast(page, /invalid|expired/i);
    await expect(page).toHaveURL(/\/verify-email/);
    clearRateLimits();
    await enterCode(page, code);
    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    watch.assertClean();
  });

  test("@mobile logging in before verifying sends to the code page; resend delivers a working code", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await registerUnverified(request, "ver-early");
    const beforeLogin = Date.now() - 500;
    await fillLogin(page, account.email, account.password);
    await toast(page, /verify your email/i);
    await expect(page).toHaveURL(/\/verify-email\?email=/);
    // Login itself mails a fresh code.
    await newestCode(request, account.email, /verification code/i, beforeLogin);

    const beforeResend = Date.now() - 500;
    clearRateLimits();
    await page.getByRole("button", { name: "Resend code" }).click();
    await expect(page.getByRole("status")).toContainText(/new code/i);
    const code = await newestCode(request, account.email, /verification code/i, beforeResend);
    clearRateLimits();
    await enterCode(page, code);
    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page).toHaveURL(/\/onboarding/);
    watch.assertClean();
  });

  test("a wrong password for an unverified account does not reveal or mail anything", async ({ page, request }) => {
    const { account } = await registerUnverified(request, "ver-wrongpw");
    const before = Date.now() - 500;
    await fillLogin(page, account.email, "Wrong!Passw0rd");
    await toast(page, /incorrect email or password/i);
    await expect(page).toHaveURL(/\/login/);
    await expect(waitForMail(request, account.email, /verification/i, { after: before, timeout: 3000 })).rejects.toThrow();
  });

  test("the confirm-email link verifies once, and opening it again is handled", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account, link } = await registerUnverified(request, "ver-link");
    clearRateLimits();
    await page.goto(link.replace(/^https?:\/\/[^/]+/, ""));
    await expect(page.getByText("Email verified successfully")).toBeVisible();
    expect((await loginStatus(request, account.email, account.password)).status).toBe(200);

    clearRateLimits();
    await page.goto(link.replace(/^https?:\/\/[^/]+/, ""));
    await expect(page.getByText(/Email verified successfully|already verified/i).first()).toBeVisible();
    await expect(page.getByText("Email verification failed")).toHaveCount(0);
    watch.assertClean();
  });

  test("a garbage confirm-email token shows the failure screen", async ({ page }) => {
    const watch = watchForBreakage(page);
    clearRateLimits();
    await page.goto("/confirm-email?token=not-a-token&email=nobody%40e2e.local");
    await expect(page.getByText("Email verification failed")).toBeVisible();
    clearRateLimits();
    await page.goto("/confirm-email?token=3f1c2b9a-1111-4222-8333-944455556666");
    await expect(page.getByText("Email verification failed")).toBeVisible();
    watch.assertClean();
  });
});

// ---------------------------------------------------------------------------
// 3. Login errors
// ---------------------------------------------------------------------------

test.describe("login", () => {
  test("@mobile wrong password and unknown email show an error and stay on login", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const account = await createVerifiedAccount(request, "login-err");
    await fillLogin(page, account.email, "Wrong!Passw0rd");
    await toast(page, /incorrect email or password/i);
    await expect(page).toHaveURL(/\/login/);

    await fillLogin(page, uniqueEmail("nobody"), PASSWORD);
    await toast(page, /incorrect email or password/i);
    await expect(page).toHaveURL(/\/login/);
    expect(await page.evaluate(() => localStorage.getItem("memento:auth"))).toBeNull();
    watch.assertClean();
  });

  test("empty and malformed login fields are caught inline", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText("Email is required")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();
    await page.getByLabel("Email").fill("bad@");
    await expect(page.getByText("Invalid email address")).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 4. Forgot password
// ---------------------------------------------------------------------------

test.describe("forgot password", () => {
  test("@mobile reset with the emailed code: wrong code rejected, new password works, old one and the code do not", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const account = await createVerifiedAccount(request, "reset");
    const started = Date.now() - 1000;
    clearRateLimits();
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/forget-password/);
    await page.getByLabel("Email").fill(account.email);
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page).toHaveURL(/\/check-mail\?email=/);
    const code = await newestCode(request, account.email, /code|password|recover/i, started);

    await enterCode(page, code === "000000" ? "111111" : "000000");
    await page.getByRole("button", { name: "Verify code" }).click();
    await toast(page, /invalid|expired/i);
    await expect(page).toHaveURL(/\/check-mail/);

    await enterCode(page, code);
    await page.getByRole("button", { name: "Verify code" }).click();
    await expect(page).toHaveURL(/\/set-password\?token=/);

    await page.getByLabel("New password", { exact: true }).fill(NEW_PASSWORD);
    await page.getByLabel("Confirm password", { exact: true }).fill("Different!1x");
    await page.getByRole("button", { name: "Reset password" }).click();
    await expect(page.getByText("Passwords must match")).toBeVisible();
    await page.getByLabel("Confirm password", { exact: true }).fill(NEW_PASSWORD);
    clearRateLimits();
    await page.getByRole("button", { name: "Reset password" }).click();
    await expect(page).toHaveURL(/\/login/);
    const success = page.getByRole("dialog").filter({ hasText: "Password reset successful" });
    await expect(success).toBeVisible();
    await success.getByRole("button", { name: "Done" }).click();
    await expect(success).toBeHidden();

    expect((await loginStatus(request, account.email, PASSWORD)).status).toBe(400);
    await fillLogin(page, account.email, NEW_PASSWORD);
    await expect(page).not.toHaveURL(/\/login/);

    // The code was spent.
    clearRateLimits();
    const reuse = await api(request, "post", "/auth/recovery/verify-code", { data: { email: account.email, code } });
    expect(reuse.status).toBeGreaterThanOrEqual(400);
    watch.assertClean();
  });

  test("an unknown email gets the same neutral response and no mail", async ({ page, request }) => {
    const email = uniqueEmail("reset-nobody");
    const started = Date.now() - 1000;
    clearRateLimits();
    await page.goto("/forget-password");
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page).toHaveURL(/\/check-mail/);
    await expect(waitForMail(request, email, /./, { after: started, timeout: 3000 })).rejects.toThrow();
  });

  test("a reset invalidates sessions that were already signed in", async ({ page, request }) => {
    const account = await createVerifiedAccount(request, "reset-sessions");
    const oldToken = await apiLogin(request, account);
    expect((await api(request, "get", "/users/profile", { token: oldToken })).status).toBe(200);
    const started = Date.now() - 1000;
    clearRateLimits();
    await api(request, "post", "/auth/recovery/send-code", { data: { email: account.email } });
    const code = await newestCode(request, account.email, /code|password|recover/i, started);
    const verified = await api(request, "post", "/auth/recovery/verify-code", { data: { email: account.email, code } });
    const set = await api(request, "post", "/auth/set-password", {
      data: { token: verified.body.data.token, password: NEW_PASSWORD },
    });
    expect(set.status, JSON.stringify(set.body)).toBe(200);
    expect((await api(request, "get", "/users/profile", { token: oldToken })).status).toBe(401);
    void page;
  });
});

// ---------------------------------------------------------------------------
// 5. Two-factor authentication
// ---------------------------------------------------------------------------

test.describe("two-factor authentication", () => {
  test("enable TOTP, log in with the code, then turn it off", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await readyMember(page, request, "tfa");
    const secret = await enable2FA(page);
    await expect(page.getByRole("dialog", { name: /two-factor/i })).toBeHidden();
    await expect(page.getByText("On", { exact: true })).toBeVisible();

    await clearBrowserSession(page);
    await fillLogin(page, account.email, account.password);
    await expect(page).toHaveURL(/\/two-factor\?token=/);
    await enterCode(page, totp(secret));
    clearRateLimits();
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page).not.toHaveURL(/\/two-factor|\/login/);

    await page.goto("/settings/security");
    await page.getByRole("button", { name: "Turn off 2FA" }).click();
    const disableDialog = page.getByRole("dialog", { name: "Turn off 2FA" });
    await expect(disableDialog).toBeVisible();
    clearRateLimits();
    await disableDialog.getByLabel("Authenticator code").fill(await freshTotp(secret));
    await disableDialog.getByRole("button", { name: "Turn off 2FA" }).click();
    await expect(disableDialog).toBeHidden();
    await expect(page.getByText("Off", { exact: true })).toBeVisible();
    await clearBrowserSession(page);
    await fillLogin(page, account.email, account.password);
    await expect(page).not.toHaveURL(/\/two-factor|\/login/);
    watch.assertClean();
  });

  test("a wrong 2FA code is rejected and the member can retry with the right one", async ({ page, request }) => {
    // BUG: a wrong code burns the pending 2FA session (consume2FAPendingToken deletes it
    // before the code is checked, api/src/module/api/auth/service.ts verify2FALogin), but
    // the web page clears the boxes and invites a retry. The correct code then fails with
    // "Invalid or expired 2FA session. Please log in again." and the member is left on /two-factor.
    // Fixed in the API; kept as a regression.
    const { account } = await readyMember(page, request, "tfa-retry");
    const secret = await enable2FA(page);
    await expect(page.getByText("On", { exact: true })).toBeVisible();
    await clearBrowserSession(page);
    await fillLogin(page, account.email, account.password);
    await expect(page).toHaveURL(/\/two-factor/);

    await enterCode(page, wrongTotp(secret));
    clearRateLimits();
    await page.getByRole("button", { name: "Verify" }).click();
    await toast(page, /invalid 2fa code/i);
    await expect(page).toHaveURL(/\/two-factor/);

    // The page clears the boxes and invites a retry; a correct code must now work.
    await enterCode(page, totp(secret));
    clearRateLimits();
    const retry = page.waitForResponse((r) => r.url().endsWith("/auth/2fa/verify"));
    await page.getByRole("button", { name: "Verify" }).click();
    const res = await retry;
    const body = await res.json().catch(() => null);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTS}/tfa-retry.png` });
    expect(res.status(), `retry with a correct code: ${JSON.stringify(body)}`).toBe(200);
    await expect(page).not.toHaveURL(/\/two-factor|\/login/);
  });

  test("opening 2FA setup again while 2FA is on does not lock the member out", async ({ page, request }) => {
    // BUG: GET /users/2fa/setup overwrites two_factor.secret even while 2FA is enabled
    // (api/src/module/api/user/service.ts setup2FA), so the paired authenticator stops working.
    // Fixed in the API; kept as a regression.
    const { account, token } = await readyMember(page, request, "tfa-resetup");
    const secret = await enable2FA(page);
    await expect(page.getByText("On", { exact: true })).toBeVisible();
    // Another client (or a stale tab) asks for setup again: it is refused with a clear message.
    const again = await api(request, "get", "/users/2fa/setup", { token });
    expect(again.status).toBe(400);
    expect(JSON.stringify(again.body)).toMatch(/already on/i);
    // The authenticator the member paired should still be the one that works.
    clearRateLimits();
    const login = await api(request, "post", "/auth/login", { data: { email: account.email, password: account.password } });
    const verify = await api(request, "post", "/auth/2fa/verify", {
      data: { two_fa_token: login.body.data.two_fa_token, code: totp(secret) },
    });
    expect(verify.status, JSON.stringify(verify.body)).toBe(200);
  });

  test("turning 2FA off asks to confirm with a code or password", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "tfa-off");
    const secret = await enable2FA(page);
    await expect(page.getByText("On", { exact: true })).toBeVisible();

    // API: an empty DELETE is now rejected.
    const off = await api(request, "delete", "/users/2fa/disable", { token });
    expect(off.status, "disable 2FA succeeded without any code or password").toBeGreaterThanOrEqual(400);

    // API: a wrong code is rejected.
    const wrongCode = await api(request, "delete", "/users/2fa/disable", { token, data: { code: "000000" } });
    expect(wrongCode.status, "disable 2FA succeeded with a wrong code").toBeGreaterThanOrEqual(400);

    // Web: clicking "Turn off 2FA" opens a confirmation dialog.
    await page.getByRole("button", { name: "Turn off 2FA" }).click();
    const dialog = page.getByRole("dialog", { name: "Turn off 2FA" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Authenticator code")).toBeVisible();

    // Enter a valid code and confirm.
    clearRateLimits();
    await dialog.getByLabel("Authenticator code").fill(await freshTotp(secret));
    await dialog.getByRole("button", { name: "Turn off 2FA" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Off", { exact: true })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
// 6. Change password, log out, log out everywhere
// ---------------------------------------------------------------------------

test.describe("password and sessions", () => {
  test("change password from settings: wrong old password rejected, new one works, old one does not", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await readyMember(page, request, "chpw");
    await page.goto("/settings/security");
    await page.getByRole("button", { name: "Change password" }).click();
    const dialog = page.getByRole("dialog", { name: "Change password" });
    await dialog.getByLabel("Old password").fill("Wrong!Passw0rd");
    await dialog.getByLabel("New password").fill(NEW_PASSWORD);
    await dialog.getByLabel("Confirm password").fill(NEW_PASSWORD);
    await dialog.getByRole("button", { name: "Save password" }).click();
    await toast(page, /incorrect password/i);
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Old password").fill(account.password);
    await dialog.getByRole("button", { name: "Save password" }).click();
    await toast(page, /password updated/i);
    await expect(dialog).toBeHidden();

    expect((await loginStatus(request, account.email, account.password)).status).toBe(400);
    await clearBrowserSession(page);
    await fillLogin(page, account.email, NEW_PASSWORD);
    await expect(page).not.toHaveURL(/\/login/);
    watch.assertClean();
  });

  test("changing the password signs out other devices", async ({ page, request }) => {
    // BUG: POST /users/change-password only updates the hash (user/service.ts setPassword);
    // unlike a reset it does not revoke sessions or bump session_version.
    // Fixed in the API; kept as a regression.
    const { account } = await readyMember(page, request, "chpw-sessions");
    const otherDevice = await apiLogin(request, account);
    await page.goto("/settings/security");
    await page.getByRole("button", { name: "Change password" }).click();
    const dialog = page.getByRole("dialog", { name: "Change password" });
    await dialog.getByLabel("Old password").fill(account.password);
    await dialog.getByLabel("New password").fill(NEW_PASSWORD);
    await dialog.getByLabel("Confirm password").fill(NEW_PASSWORD);
    await dialog.getByRole("button", { name: "Save password" }).click();
    await toast(page, /password updated/i);
    const stillIn = await api(request, "get", "/users/profile", { token: otherDevice });
    expect(stillIn.status, "other device's session survived a password change").toBe(401);
  });

  test("@mobile log out from the account menu ends the session", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    await readyMember(page, request, "logout");
    const token = await page.evaluate(() => JSON.parse(localStorage.getItem("memento:auth")!).access_token as string);
    await page.goto("/settings");
    const hubLogout = page.getByRole("button", { name: "Logout", exact: true });
    await expect(page.getByRole("heading", { name: "Settings", exact: true })).toBeVisible();
    if (test.info().project.name === "mobile-web") {
      // Phone layout: the settings hub has its own Logout row.
      await hubLogout.click();
    } else {
      await page.getByRole("button", { name: /Ada/ }).last().click();
      await page.getByRole("menuitem", { name: "Log out" }).click();
    }
    await page.getByRole("alertdialog", { name: "Log out of this device?" }).getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(await page.evaluate(() => localStorage.getItem("memento:auth"))).toBeNull();
    expect((await api(request, "get", "/users/profile", { token })).status).toBe(401);
    await page.goto("/overview");
    await expect(page).toHaveURL(/\/login/);
    watch.assertClean();
  });

  test("log out of all devices from settings ends the other sessions and keeps this one", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { account } = await readyMember(page, request, "logout-all");
    const otherDevice = await apiLogin(request, account);
    await page.goto("/settings/privacy");
    await page.getByRole("button", { name: "Log out", exact: true }).click();
    await page.getByRole("dialog", { name: "Log out of all other devices?" }).getByRole("button", { name: "Log out", exact: true }).click();
    await toast(page, /other devices/i);
    expect((await api(request, "get", "/users/profile", { token: otherDevice })).status).toBe(401);
    const token = await page.evaluate(() => JSON.parse(localStorage.getItem("memento:auth")!).access_token as string);
    expect((await api(request, "get", "/users/profile", { token })).status).toBe(200);
    watch.assertClean();
  });
});

// ---------------------------------------------------------------------------
// 7. Profile
// ---------------------------------------------------------------------------

test("profile name edit persists after reload", async ({ page, request }) => {
  const watch = watchForBreakage(page);
  const { token } = await readyMember(page, request, "profile");
  await page.goto("/settings/general");
  const form = page.getByRole("form", { name: "Your name and birthday" });
  await expect(form.getByLabel("First name")).toHaveValue("Ada");
  await expect(form.getByLabel("Last name")).toHaveValue("Lovelace");
  await form.getByLabel("First name").fill("Grace");
  await form.getByLabel("Last name").fill("Brewster Hopper");
  await form.getByRole("button", { name: "Save changes" }).click();
  await toast(page, /updated|success/i);
  await page.reload();
  const saved = page.getByRole("form", { name: "Your name and birthday" });
  await expect(saved.getByLabel("First name")).toHaveValue("Grace");
  await expect(saved.getByLabel("Last name")).toHaveValue("Brewster Hopper");
  const profile = await api(request, "get", "/users/profile", { token });
  expect(profile.body.data).toMatchObject({ first_name: "Grace", last_name: "Brewster Hopper" });
  watch.assertClean();
});

// ---------------------------------------------------------------------------
// 8. Delete account
// ---------------------------------------------------------------------------

// Product intent (api/src/module/api/user/service.ts deleteUser, and the dialog
// copy): deletion deactivates the account at once and purges it after a 14-day
// grace period; signing in within the grace period reactivates it. So the email
// cannot be registered again during the grace period.
test("delete account: sessions end, the email stays reserved, and signing in reactivates", async ({ page, request }) => {
  const watch = watchForBreakage(page);
  const { account, token } = await readyMember(page, request, "delete");
  await page.goto("/settings/privacy");
  await page.getByRole("button", { name: "Delete account" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Start deletion process" }).click();
  const confirm = dialog.getByRole("button", { name: "Log out and delete account" });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(/to confirm this action/).fill("delete");
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(/to confirm this action/).fill("DELETE");
  await confirm.click();
  await expect(page).toHaveURL(/\/login/);
  expect((await api(request, "get", "/users/profile", { token })).status).toBe(401);

  clearRateLimits();
  const again = await api(request, "post", "/auth/register", {
    data: { email: account.email, password: PASSWORD, first_name: "Ada", last_name: "Again" },
  });
  expect(again.status).toBeGreaterThanOrEqual(400);

  await fillLogin(page, account.email, account.password);
  await expect(page).not.toHaveURL(/\/login/);
  const fresh = await apiLogin(request, account);
  const profile = await api(request, "get", "/users/profile", { token: fresh });
  expect(profile.status).toBe(200);
  watch.assertClean();
  void completeOnboarding;
});
