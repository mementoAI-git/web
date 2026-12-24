// Helpers for the live end-to-end suite. They talk to the local API
// (E2E_API_URL), the Mailpit catcher (E2E_MAIL_URL) and the local Redis.
import { execFileSync } from "node:child_process";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const API = process.env.E2E_API_URL ?? "http://localhost:3100";
export const MAIL = process.env.E2E_MAIL_URL ?? "http://localhost:8026";
export const PASSWORD = "Str0ng!Passw0rd#e2e";

export interface Account {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

let counter = 0;
export function uniqueEmail(tag: string): string {
  counter += 1;
  return `${tag}-${Date.now().toString(36)}-${counter}@e2e.local`.toLowerCase();
}

/** Auth routes are rate limited per IP; tests share one IP. */
export function clearRateLimits(): void {
  const keys = execFileSync(
    "docker",
    ["exec", "tear-redis", "redis-cli", "-n", "5", "--scan", "--pattern", "rl:*"],
    { encoding: "utf8" },
  )
    .split("\n")
    .filter(Boolean);
  if (keys.length) execFileSync("docker", ["exec", "tear-redis", "redis-cli", "-n", "5", "del", ...keys]);
}

interface MailSummary {
  ID: string;
  Subject: string;
  To: { Address: string }[];
  Created: string;
}

/** Waits for the newest email to `to` whose subject matches, and returns its text. */
export async function waitForMail(
  request: APIRequestContext,
  to: string,
  subject: RegExp,
  { after = 0, timeout = 20_000 }: { after?: number; timeout?: number } = {},
): Promise<{ subject: string; text: string; html: string }> {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    const res = await request.get(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages } = (await res.json()) as { messages: MailSummary[] };
    const hit = messages.find((m) => subject.test(m.Subject) && new Date(m.Created).getTime() >= after);
    if (hit) {
      const full = await (await request.get(`${MAIL}/api/v1/message/${hit.ID}`)).json();
      return { subject: hit.Subject, text: full.Text as string, html: full.HTML as string };
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email to ${to} matching ${subject} within ${timeout}ms`);
}

export function firstLink(text: string, path: string): string {
  const match = text.match(new RegExp(`https?://[^\\s)]*${path}[^\\s)]*`));
  if (!match) throw new Error(`No ${path} link in email`);
  return match[0];
}

export function sixDigitCode(text: string): string {
  const match = text.match(/\b(\d{6})\b/);
  if (!match) throw new Error("No 6-digit code in email");
  return match[1];
}

// Live tests read loosely shaped API JSON; callers narrow `data` where it matters.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function api<T = any>(
  request: APIRequestContext,
  method: "get" | "post" | "put" | "patch" | "delete",
  path: string,
  { token, data }: { token?: string; data?: unknown } = {},
): Promise<{ status: number; body: { success?: boolean; message?: string; data: T } }> {
  const res = await request[method](`${API}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    data: data as Record<string, unknown> | undefined,
  });
  let body: { success?: boolean; message?: string; data: T };
  try {
    body = await res.json();
  } catch {
    body = { data: null as T };
  }
  return { status: res.status(), body };
}
export { api };

/** Registers through the API and confirms the email with the emailed link. */
export async function createVerifiedAccount(
  request: APIRequestContext,
  tag = "user",
  names: { firstName?: string; lastName?: string } = {},
): Promise<Account> {
  clearRateLimits();
  const account: Account = {
    email: uniqueEmail(tag),
    password: PASSWORD,
    firstName: names.firstName ?? "Ada",
    lastName: names.lastName ?? "Lovelace",
  };
  const started = Date.now() - 1000;
  const reg = await api(request, "post", "/auth/register", {
    data: {
      email: account.email,
      password: account.password,
      first_name: account.firstName,
      last_name: account.lastName,
    },
  });
  expect(reg.status, JSON.stringify(reg.body)).toBe(200);
  const mail = await waitForMail(request, account.email, /confirm/i, { after: started });
  const link = new URL(firstLink(mail.text, "/confirm-email"));
  const verified = await api(request, "post", "/auth/verify-email", {
    data: { token: link.searchParams.get("token"), email: account.email },
  });
  expect(verified.status, JSON.stringify(verified.body)).toBe(200);
  return account;
}

/** Logs in through the API; returns the access token for seeding data. */
export async function apiLogin(request: APIRequestContext, account: Account): Promise<string> {
  clearRateLimits();
  const res = await api(request, "post", "/auth/login", {
    data: { email: account.email, password: account.password },
  });
  expect(res.status, JSON.stringify(res.body)).toBe(200);
  return res.body.data.access_token as string;
}

/** Logs in through the web login form. */
export async function loginInBrowser(page: Page, account: Account): Promise<void> {
  clearRateLimits();
  await page.goto("/login");
  await page.getByLabel(/email/i).first().fill(account.email);
  await page.getByLabel(/password/i).first().fill(account.password);
  await page.getByRole("button", { name: /^(log ?in|sign ?in|continue)$/i }).first().click();
  await expect(page).not.toHaveURL(/\/login(\?|$)/, { timeout: 20_000 });
}

/** Collects uncaught page errors and failed (5xx) API calls during a test. */
export function watchForBreakage(page: Page) {
  const problems: string[] = [];
  page.on("pageerror", (err) => problems.push(`pageerror: ${err.message}`));
  page.on("response", (res) => {
    if (res.url().startsWith(API) && res.status() >= 500) {
      problems.push(`${res.status()} ${res.request().method()} ${res.url().replace(API, "")}`);
    }
  });
  return {
    problems,
    assertClean: () => expect(problems, problems.join("\n")).toEqual([]),
  };
}

/** Skips onboarding through the API so a test can start inside the app. */
export async function skipOnboarding(request: APIRequestContext, token: string): Promise<void> {
  const res = await api(request, "post", "/users/onboarding/skip", { token });
  expect(res.status, JSON.stringify(res.body)).toBeLessThan(300);
}

/** Completes onboarding through the API with a few answers. */
export async function completeOnboarding(request: APIRequestContext, token: string): Promise<void> {
  const res = await api(request, "post", "/users/complete-onboarding", {
    token,
    data: {
      self_description: "I grew up by the sea and love telling stories about my grandmother.",
      join_reasons: ["Preserve my stories"],
      current_priority: ["Family"],
    },
  });
  expect(res.status, JSON.stringify(res.body)).toBeLessThan(300);
}

/** A verified, onboarded member, logged in on `page`. */
export async function readyMember(
  page: Page,
  request: APIRequestContext,
  tag = "member",
  names: { firstName?: string; lastName?: string } = {},
): Promise<{ account: Account; token: string }> {
  const account = await createVerifiedAccount(request, tag, names);
  const token = await apiLogin(request, account);
  await completeOnboarding(request, token);
  await loginInBrowser(page, account);
  return { account, token };
}
