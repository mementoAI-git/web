// Stories, media uploads and sharing, end to end against the real local API.
import { execFileSync } from "node:child_process";
import { deflateSync } from "node:zlib";
import { mkdirSync, existsSync } from "node:fs";
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { api, API, readyMember, watchForBreakage } from "./support";

const SHOTS = "test-results/live-stories/shots";

// Fake microphone and camera for the voice recording test (harmless elsewhere).
test.use({ launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] } });
mkdirSync(SHOTS, { recursive: true });

// ---------- fixtures ----------

function crc32(buf: Buffer): number {
  let c = ~0;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
/** A real RGB PNG (a colour gradient), `size` x `size` pixels. */
function makePng(size = 64): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = (x * 4) & 255;
      raw[o + 1] = (y * 4) & 255;
      raw[o + 2] = 160;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}
/** A mono 16-bit PCM WAV with a 440 Hz tone. */
function makeWav(seconds = 1, rate = 16_000): Buffer {
  const samples = seconds * rate;
  const data = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 12_000), i * 2);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}
/** A 1 s VP8 WebM (Chromium can play it), or null when ffmpeg is missing. */
function makeWebm(): Buffer | null {
  const out = "/tmp/stories-e2e-fixture.webm";
  try {
    if (!existsSync(out)) {
      execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "testsrc=duration=1:size=160x120:rate=10", "-c:v", "libvpx", "-b:v", "200k", out]);
    }
    return execFileSync("cat", [out], { maxBuffer: 10 * 1024 * 1024 }) as unknown as Buffer;
  } catch {
    return null;
  }
}

// ---------- helpers ----------

const titleField = (page: Page) => page.locator("#create-memory-title-next, textarea[aria-label='Title']").first();
const bodyField = (page: Page) => page.locator("[contenteditable='true'][aria-label='Story']").first();
const toast = (page: Page, text: string | RegExp) => page.locator("[data-sonner-toast]").filter({ hasText: text });

async function openComposer(page: Page) {
  await page.goto("/stories");
  await page.getByRole("button", { name: /^write$/i }).first().click();
  await expect(titleField(page)).toBeVisible();
}

async function publish(page: Page) {
  const desktop = page.getByRole("button", { name: "Publish Story" });
  if (await desktop.isVisible()) {
    await desktop.click();
  } else {
    await page.getByRole("button", { name: "Next step" }).click();
    await page.getByRole("button", { name: /^Post now/ }).click();
  }
}

async function writeStory(page: Page, title: string, body: string) {
  await openComposer(page);
  await titleField(page).fill(title);
  if (body) await bodyField(page).fill(body);
  await publish(page);
  await expect(page.getByText(/Story published/i)).toBeVisible();
  await page.getByRole("button", { name: "Dismiss", exact: true }).click();
  await expect(page.getByText(/Story published/i)).toBeHidden();
}

type Story = { _id: string; title: string; body: string; visibility: string; status: string; capture_source?: string; attachments: Array<{ type: string }> };
async function myStories(request: APIRequestContext, token: string, query = ""): Promise<Story[]> {
  const res = await api(request, "get", `/memories/stories?page=1&limit=100${query}`, { token });
  expect(res.status).toBe(200);
  return res.body.data.docs as Story[];
}
async function findStory(request: APIRequestContext, token: string, title: string): Promise<Story> {
  const hit = (await myStories(request, token)).find((s) => s.title === title);
  expect(hit, `story "${title}" not found via API`).toBeTruthy();
  const full = await api(request, "get", `/memories/${hit!._id}`, { token });
  return full.body.data as Story;
}
async function storageUsed(request: APIRequestContext, token: string): Promise<number> {
  const res = await api(request, "get", "/billing/usage", { token });
  expect(res.status).toBe(200);
  return res.body.data.storage_used_bytes as number;
}

/** Opens the story's attachment viewer, steps through every file and returns which media kinds loaded. */
async function previewMediaKinds(page: Page, count: number): Promise<string[]> {
  await page.getByRole("complementary", { name: "Story attachments" }).locator("img, button, [role=button]").first().click();
  const kinds = new Set<string>();
  for (let i = 1; i <= count; i++) {
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SHOTS}/preview-${i}.png` });
    const media = page.locator("audio, video");
    for (let k = 0; k < (await media.count()); k++) {
      const el = media.nth(k);
      const tag = await el.evaluate((m) => m.tagName.toLowerCase());
      await expect
        .poll(() => el.evaluate((m: HTMLMediaElement) => (m.error ? -1 : m.readyState)), { timeout: 15_000, message: `${tag} in file ${i} never loaded` })
        .toBeGreaterThan(0);
      kinds.add(tag);
    }
    const previewImg = page.getByRole("dialog", { name: /^Preview .*\.(png|jpe?g|webp|gif)$/i }).locator("img[src*='/files/']");
    if (await previewImg.count()) {
      await expect.poll(() => previewImg.first().evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
      kinds.add("image");
    }
    if (i < count) await page.getByRole("button", { name: "Next file" }).last().click();
  }
  return [...kinds];
}

async function fileCount(request: APIRequestContext, token: string): Promise<number> {
  const res = await api(request, "get", "/files?page=1&limit=100", { token });
  const data = res.body.data as unknown[] | { docs?: unknown[] } | null;
  return (Array.isArray(data) ? data : data?.docs ?? []).length;
}

async function attach(page: Page, kind: "Photos" | "Videos" | "Audio" | "Documents", file: { name: string; mimeType: string; buffer: Buffer }) {
  await page.getByRole("button", { name: "Add attachment" }).first().click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("menuitem", { name: kind }).click();
  await (await chooser).setFiles(file);
}

/** Opens a story in the reader and returns the dialog region holding it. */
async function openStory(page: Page, id: string) {
  await page.goto(`/stories/${id}`);
  await expect(page.getByRole("button", { name: /^Edit( story)?$/ }).first()).toBeVisible();
}

/** Opens the Share dialog from an open story (desktop menu or the phone actions sheet). */
async function openShareDialog(page: Page) {
  await page.getByRole("button", { name: "Story actions" }).last().click();
  const desktopItem = page.getByRole("menuitem", { name: "Share story" });
  const phoneItem = page.getByRole("button", { name: "Share now" });
  await expect(desktopItem.or(phoneItem).first()).toBeVisible();
  if (await desktopItem.isVisible()) await desktopItem.click();
  else await phoneItem.click();
  await expect(page.getByText(/Share this Story/i).first()).toBeVisible();
}

// =====================================================================
// 1. Written stories
// =====================================================================

test.describe("written stories", () => {
  test("a written story is saved, listed, opens and survives a reload @mobile", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { token } = await readyMember(page, request, "story-basic");
    const title = `Summer at the lake ${Date.now()}`;
    await writeStory(page, title, "We swam every morning before breakfast.");

    await page.goto("/stories");
    const row = page.getByText(title).first();
    await expect(row).toBeVisible();
    await row.click();
    await expect(page.getByText("We swam every morning before breakfast.").first()).toBeVisible();

    const story = await findStory(request, token, title);
    expect(story.status).toBe("save");
    await page.reload();
    await expect(page.getByText(title).first()).toBeVisible();
    await page.goto(`/stories/${story._id}`);
    await expect(page.getByText("We swam every morning before breakfast.").first()).toBeVisible();
    watch.assertClean();
  });

  test("an empty story is blocked with a message", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "story-empty");
    await openComposer(page);
    await publish(page);
    await expect(toast(page, /add some content or a media file/i)).toBeVisible();

    await titleField(page).fill("Only a title");
    await publish(page);
    await expect(toast(page, /add some content or a media file/i)).toBeVisible();
    expect(await myStories(request, token)).toHaveLength(0);
  });

  test("an untitled story saves as a quick note for Memento to name", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "story-untitled");
    await openComposer(page);
    await bodyField(page).fill("We walked to the lighthouse after dinner.");
    await publish(page);
    await expect.poll(async () => (await myStories(request, token)).length, { timeout: 15_000 }).toBe(1);
    const [story] = await myStories(request, token);
    expect(story.capture_source).toBe("quick");
  });

  test("a whitespace-only story is blocked", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "story-blank");
    await openComposer(page);
    await titleField(page).fill("   ");
    await bodyField(page).fill("   ");
    await publish(page);
    await page.waitForTimeout(2000);
    const saved = await myStories(request, token);
    await page.screenshot({ path: `${SHOTS}/blank-story.png` });
    expect(saved, `a blank story was saved: ${JSON.stringify(saved.map((s) => s.title))}`).toHaveLength(0);
  });

  test("a story titled \"0\" can be saved", async ({ page, request }) => {
    // BUG: the composer's isEmpty() (src/utility/index.ts:135) treats "0", "null"
    // and "undefined" as empty, so these titles became quick notes.
    const { token } = await readyMember(page, request, "story-zero");
    await openComposer(page);
    await titleField(page).fill("0");
    await bodyField(page).fill("The day the counter was reset to zero.");
    await publish(page);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${SHOTS}/title-zero.png` });
    const saved = await myStories(request, token);
    expect(saved.map((s) => s.title), "title \"0\" is kept as the member wrote it").toContain("0");
  });

  test("a 20,000 character story saves whole", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "story-long");
    const title = `Long story ${Date.now()}`;
    const body = ("Lorem ipsum dolor sit amet consectetur. ".repeat(500)).slice(0, 20_000) + "THE-END-MARKER";
    await writeStory(page, title, body);
    const story = await findStory(request, token, title);
    expect(story.body).toContain("THE-END-MARKER");
    expect(story.body.replace(/<[^>]+>/g, "").length).toBeGreaterThanOrEqual(20_000);
    await openStory(page, story._id);
    await expect(page.getByText(/THE-END-MARKER/).first()).toBeAttached();
  });

  test("emoji, RTL and HTML-like text render as text and never execute", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const dialogs: string[] = [];
    page.on("dialog", async (d) => {
      dialogs.push(d.message());
      await d.dismiss();
    });
    const { token } = await readyMember(page, request, "story-xss");
    const title = `Grandma 👵🏽 שלום مرحبا <b>bold</b> ${Date.now()}`;
    const body = `<script>alert(1)</script> <img src=x onerror=alert(2)> 🎉 עברית العربية`;
    await writeStory(page, title, body);

    const story = await findStory(request, token, title);
    await openStory(page, story._id);
    await expect(page.getByText("<script>alert(1)</script>", { exact: false }).first()).toBeVisible();
    await expect(page.getByText(/👵🏽 שלום مرحبا <b>bold<\/b>/).first()).toBeVisible();
    await expect(page.getByText(/עברית العربية/).first()).toBeVisible();
    await page.reload();
    await page.waitForTimeout(1500);
    expect(dialogs, "an injected script ran").toEqual([]);
    watch.assertClean();
  });

  test("double-clicking publish creates one story", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "story-dbl");
    const title = `Double click ${Date.now()}`;
    await openComposer(page);
    await titleField(page).fill(title);
    await bodyField(page).fill("Only once please.");
    await page.getByRole("button", { name: "Publish Story" }).dblclick();
    await expect(page.getByText(/Story published/i)).toBeVisible();
    await page.waitForTimeout(2000);
    const same = (await myStories(request, token)).filter((s) => s.title === title);
    expect(same).toHaveLength(1);
  });
});

// =====================================================================
// 2. Edit and delete
// =====================================================================

test.describe("edit and delete", () => {
  test("editing a story saves the change and it persists", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { token } = await readyMember(page, request, "story-edit");
    const title = `Before edit ${Date.now()}`;
    await writeStory(page, title, "Original body.");
    const story = await findStory(request, token, title);

    await openStory(page, story._id);
    await page.getByRole("button", { name: "Edit story" }).click();
    const titleBox = page.getByRole("textbox", { name: "Story title" });
    await titleBox.fill(`${title} (edited)`);
    await bodyField(page).fill("Edited body.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(toast(page, "Story updated")).toBeVisible();

    await page.reload();
    await expect(page.getByText(`${title} (edited)`).first()).toBeVisible();
    await expect(page.getByText("Edited body.").first()).toBeVisible();
    const after = (await api(request, "get", `/memories/${story._id}`, { token })).body.data;
    expect(after.title).toBe(`${title} (edited)`);
    watch.assertClean();
  });

  test("editing cannot empty a story's title and body", async ({ page, request }) => {
    // BUG: the reader's Save changes (src/components/modal/memory/view.tsx:283) has no
    // title check and PUT /memories/:id accepts title "" (api memory/validator.ts:192),
    // so a story can be saved with an empty title; the reader then shows "Story".
    // Fixed in the API; kept as a regression.
    const { token } = await readyMember(page, request, "story-edit-empty");
    const title = `Will be emptied ${Date.now()}`;
    await writeStory(page, title, "Some words.");
    const story = await findStory(request, token, title);
    await openStory(page, story._id);
    await page.getByRole("button", { name: "Edit story" }).click();
    await page.getByRole("textbox", { name: "Story title" }).fill("");
    await bodyField(page).fill("");
    const save = page.getByRole("button", { name: "Save changes" });
    if (await save.isEnabled()) await save.click();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SHOTS}/edit-emptied.png` });
    const after = (await api(request, "get", `/memories/${story._id}`, { token })).body.data;
    expect(after.title, "the edit saved a story with no title").not.toBe("");
  });

  test("deleting a story removes it and its URL shows not-found", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    const { token } = await readyMember(page, request, "story-del");
    const title = `To delete ${Date.now()}`;
    await writeStory(page, title, "Short lived.");
    const story = await findStory(request, token, title);

    await openStory(page, story._id);
    await page.getByRole("button", { name: "Story actions" }).last().click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Move to Deleted" }).click();
    await expect(toast(page, "Memory moved to Deleted")).toBeVisible();
    await expect(page).toHaveURL(/\/stories$/);
    await expect(page.getByRole("tab", { name: /^All 0/ })).toBeVisible();
    expect((await myStories(request, token)).map((s) => s.title)).not.toContain(title);
    expect((await api(request, "get", `/memories/${story._id}`, { token })).status).toBe(404);

    // It sits in Deleted and can be purged.
    await page.getByRole("tab", { name: /^Deleted 1/ }).click();
    await expect(page.getByText(title).first()).toBeVisible();

    await page.goto(`/stories/${story._id}`);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${SHOTS}/deleted-story-url.png` });
    await expect(page.getByText(/not found|isn.t available|deleted|no longer|couldn.t/i).first()).toBeVisible();
    watch.assertClean();
  });
});

// =====================================================================
// 3. Media
// =====================================================================

test.describe("media", () => {
  test("image, audio and video upload, show after reload and count toward storage", async ({ page, request }) => {
    test.setTimeout(150_000);
    const watch = watchForBreakage(page);
    const { token } = await readyMember(page, request, "media");
    const before = await storageUsed(request, token);
    const png = makePng(64);
    const wav = makeWav(1);
    const webm = makeWebm();

    const title = `With media ${Date.now()}`;
    await openComposer(page);
    await titleField(page).fill(title);
    await bodyField(page).fill("Pictures and sounds from the trip.");
    await attach(page, "Photos", { name: "lake.png", mimeType: "image/png", buffer: png });
    await attach(page, "Audio", { name: "waves.wav", mimeType: "audio/wav", buffer: wav });
    if (webm) await attach(page, "Videos", { name: "boat.webm", mimeType: "video/webm", buffer: webm });
    // Wait for every upload to land before publishing.
    await expect.poll(() => fileCount(request, token), { timeout: 45_000 }).toBeGreaterThanOrEqual(webm ? 3 : 2);
    await page.screenshot({ path: `${SHOTS}/media-composer.png` });
    await publish(page);
    await expect(page.getByText(/Story published/i)).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Dismiss", exact: true }).click();

    const story = await findStory(request, token, title);
    expect(story.attachments.map((a) => a.type).sort()).toEqual(
      expect.arrayContaining(["audio/wav", "image/png", ...(webm ? ["video/webm"] : [])]),
    );

    await openStory(page, story._id);
    await page.reload();
    await expect(page.getByRole("button", { name: "Edit story" })).toBeVisible();
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SHOTS}/media-story.png` });
    // The image actually decodes.
    const img = page.locator("img[src*='/files/']").first();
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
    // Open the attachments and check each audio/video actually loads.
    const kinds = await previewMediaKinds(page, webm ? 3 : 2);
    expect(kinds).toEqual(expect.arrayContaining(["image", "audio", ...(webm ? ["video"] : [])]));
    await page.keyboard.press("Escape");

    const after = await storageUsed(request, token);
    expect(after - before).toBeGreaterThanOrEqual(png.length + wav.length);

    // Settings shows the usage too.
    await page.goto("/settings/billing");
    const card = page.getByRole("region", { name: "Storage" });
    await expect(card).toBeVisible();
    await expect(card).not.toContainText(/^Storage\s*0 B \//);
    await page.screenshot({ path: `${SHOTS}/settings-storage.png` });
    watch.assertClean();
  });

  test("an unsupported file type is refused with a message", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "media-badtype");
    await openComposer(page);
    await attach(page, "Documents", { name: "run.exe", mimeType: "application/x-msdownload", buffer: Buffer.from("MZ fake exe") });
    await expect(toast(page, /file type isn.t supported/i)).toBeVisible();
    // An image picker that gets an SVG.
    await attach(page, "Photos", { name: "x.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>") });
    await expect(toast(page, /file type isn.t supported/i).first()).toBeVisible();
    expect(await storageUsed(request, token)).toBe(0);
  });

  test("a file over 15 MB is refused with a clear message", async ({ page, request }) => {
    test.setTimeout(120_000);
    const { token } = await readyMember(page, request, "media-big");
    await openComposer(page);
    await titleField(page).fill("Big file");
    const big = Buffer.alloc(16 * 1024 * 1024, 0);
    makeWav(1).copy(big); // valid WAV header in front
    await attach(page, "Audio", { name: "huge.wav", mimeType: "audio/wav", buffer: big });
    await expect(toast(page, /15 ?MB|too large|file size|exceeds/i).first()).toBeVisible({ timeout: 60_000 });
    await page.screenshot({ path: `${SHOTS}/too-big.png` });
    expect(await storageUsed(request, token)).toBe(0);
  });

  test("removing an attachment while it uploads leaves nothing behind", async ({ page, request }) => {
    const { token } = await readyMember(page, request, "media-cancel");
    // Hold the upload response so the attachment is still in flight.
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    await page.route(`${API}/files/upload`, async (route) => {
      const response = await route.fetch();
      await gate;
      await route.fulfill({ response });
    });
    await openComposer(page);
    await titleField(page).fill("Cancelled upload");
    await bodyField(page).fill("Never mind the photo.");
    await attach(page, "Photos", { name: "oops.png", mimeType: "image/png", buffer: makePng(48) });
    const remove = page.getByRole("button", { name: /^Remove/ }).first();
    await expect(remove).toBeVisible();
    await remove.click();
    release();
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SHOTS}/cancel-upload.png` });
    await page.unroute(`${API}/files/upload`);
    // The composer shows no attachment and the story can be published without it.
    await publish(page);
    await expect(page.getByText(/Story published/i)).toBeVisible();
    const story = await findStory(request, token, "Cancelled upload");
    expect(story.attachments).toHaveLength(0);
    // The removed upload must not keep using the member's storage.
    expect(await storageUsed(request, token), "storage still counts the file removed mid-upload").toBe(0);
  });

  test("deleting a story with media frees its storage", async ({ page, request }) => {
    // BUG: the purge worker (api services/memory-lifecycle.ts purgeClaimedMemory) deletes
    // the File rows and objects but never calls reconcileStorageUsage, so Settings keeps
    // counting the bytes until the nightly reconcile-billing-usage job (02:30).
    // Fixed in the API; kept as a regression.
    test.setTimeout(150_000);
    const { token } = await readyMember(page, request, "media-free");
    const title = `Media to delete ${Date.now()}`;
    await openComposer(page);
    await titleField(page).fill(title);
    await attach(page, "Photos", { name: "gone.png", mimeType: "image/png", buffer: makePng(128) });
    await expect.poll(() => storageUsed(request, token), { timeout: 30_000 }).toBeGreaterThan(0);
    await publish(page);
    await expect(page.getByText(/Story published/i)).toBeVisible();
    await page.getByRole("button", { name: "Dismiss", exact: true }).click();
    const used = await storageUsed(request, token);
    expect(used).toBeGreaterThan(0);
    const story = await findStory(request, token, title);

    // Move to Deleted (recoverable for 14 days, so the file is kept).
    await openStory(page, story._id);
    await page.getByRole("button", { name: "Story actions" }).last().click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Move to Deleted" }).click();
    await expect(toast(page, "Memory moved to Deleted")).toBeVisible();

    // Then delete it permanently from the Deleted tab.
    await page.getByRole("tab", { name: /^Deleted 1/ }).click();
    await expect(page.getByText(title).first()).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTS}/deleted-tab.png` });
    await page.getByRole("button", { name: "Story actions" }).filter({ visible: true }).last().click();
    await page.screenshot({ path: `${SHOTS}/deleted-menu.png` });
    await page.getByRole("menuitem", { name: "Delete permanently" }).click();
    await page.getByRole("button", { name: "Delete permanently" }).click();
    await expect(toast(page, "Memory permanently deleted")).toBeVisible();

    // The purge worker runs every minute; give it two cycles.
    await expect
      .poll(() => fileCount(request, token), { timeout: 130_000, intervals: [5_000] })
      .toBe(0);
    await page.goto("/settings/billing");
    await page.screenshot({ path: `${SHOTS}/storage-after-purge.png` });
    expect(await storageUsed(request, token), "storage still counts the purged story's files").toBe(0);
  });
});

// =====================================================================
// 4. Voice recording
// =====================================================================

test.describe("voice recording", () => {
  test("a recorded voice note is saved with the story", async ({ page, request, context }) => {
    test.setTimeout(120_000);
    await context.grantPermissions(["microphone", "camera"]);
    const { token } = await readyMember(page, request, "voice");
    const title = `Voice note ${Date.now()}`;
    await openComposer(page);
    await titleField(page).fill(title);
    await page.getByRole("button", { name: "Record audio" }).first().click();
    const stop = page.getByRole("button", { name: "Stop recording" });
    await expect(stop).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SHOTS}/voice-recording.png` });
    await stop.click();
    await expect.poll(async () => (await storageUsed(request, token)), { timeout: 30_000 }).toBeGreaterThan(0);
    await page.screenshot({ path: `${SHOTS}/voice-recorded.png` });
    await publish(page);
    await expect(page.getByText(/Story published/i)).toBeVisible({ timeout: 30_000 });
    const story = await findStory(request, token, title);
    expect(story.attachments.some((a) => String(a.type).startsWith("audio/")), "the voice recording is not attached").toBe(true);
    await openStory(page, story._id);
    expect(await previewMediaKinds(page, 1)).toContain("audio");
  });
});

// =====================================================================
// 5. Sharing (two-step: sharing never makes a story public by itself)
// =====================================================================

async function publicStatus(request: APIRequestContext, id: string) {
  return (await api(request, "get", `/memories/public/${id}`)).status;
}

test.describe("sharing", () => {
  test("sharing keeps a story private until the member publishes it; the public link follows @mobile", async ({ page, request, browser }) => {
    test.setTimeout(150_000);
    const watch = watchForBreakage(page);
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    const { token } = await readyMember(page, request, "share");
    const title = `Shared story ${Date.now()}`;
    await openComposer(page);
    await titleField(page).fill(title);
    await bodyField(page).fill("For the family.");
    await publish(page);
    await expect(page.getByText(/Story published/i)).toBeVisible();
    const story = await findStory(request, token, title);
    // Publishing a story to my Memento does not make it public.
    expect(story.visibility).toBe("private");
    expect(await publicStatus(request, story._id)).toBe(404);

    // Copy link on the success screen asks first; "Keep private" keeps it private.
    // (At phone size that confirmation is unreachable; see the separate test below.)
    if (test.info().project.name !== "mobile-web") {
      await page.getByRole("button", { name: "Copy story link" }).click();
      await expect(page.getByRole("alertdialog", { name: "Make this story public?" })).toBeVisible();
      await page.getByRole("button", { name: "Keep private" }).click();
      await page.waitForTimeout(800);
      expect(await publicStatus(request, story._id)).toBe(404);
    }
    await page.getByRole("button", { name: "Dismiss", exact: true }).click();

    // Opening the Share dialog and looking at it changes nothing.
    await openStory(page, story._id);
    await openShareDialog(page);
    await page.waitForTimeout(1500);
    expect((await api(request, "get", `/memories/${story._id}`, { token })).body.data.visibility).toBe("private");
    expect(await publicStatus(request, story._id)).toBe(404);

    // Logged out, the link says the story isn't available.
    const anon = await browser.newContext();
    const anonPage = await anon.newPage();
    await anonPage.goto(`/post/${story._id}`);
    await expect(anonPage.getByRole("heading", { name: /isn.t available/i })).toBeVisible();
    await expect(anonPage.getByText("For the family.")).toHaveCount(0);

    // Explicit publish: "Copy" then "Make public and copy".
    await page.getByRole("button", { name: /Copy share link|^Copy link$/ }).first().click();
    await page.getByRole("button", { name: "Make public and copy" }).click();
    await expect(toast(page, /story is public|anyone with the link/i).first()).toBeVisible();
    expect(await publicStatus(request, story._id)).toBe(200);

    await anonPage.goto(`/post/${story._id}`);
    await expect(anonPage.getByText(title).first()).toBeVisible();
    await expect(anonPage.getByText("For the family.").first()).toBeVisible();
    // The public payload does not leak private owner fields.
    const pub = (await api(request, "get", `/memories/public/${story._id}`)).body.data as Record<string, unknown>;
    expect(JSON.stringify(pub)).not.toMatch(/@e2e\.local/);

    // Unpublish (back to private) through the owner's API, then the link closes.
    const unpub = await api(request, "put", `/memories/${story._id}`, { token, data: { visibility: "private", groups: [], beneficiaries: [] } });
    expect(unpub.status).toBe(200);
    await anonPage.goto(`/post/${story._id}`);
    await expect(anonPage.getByRole("heading", { name: /isn.t available/i })).toBeVisible();

    // Publish again, delete: the link closes again.
    await api(request, "put", `/memories/${story._id}`, { token, data: { visibility: "everyone" } });
    expect(await publicStatus(request, story._id)).toBe(200);
    await api(request, "delete", `/memories/${story._id}`, { token, data: { delete_permanently: false } });
    await anonPage.goto(`/post/${story._id}`);
    await expect(anonPage.getByRole("heading", { name: /isn.t available/i })).toBeVisible();
    expect(await publicStatus(request, story._id)).toBe(404);
    await anon.close();
    watch.assertClean();
  });

  test("the make-public confirmation on the publish success sheet can be answered @mobile", async ({ page, request }) => {
    // BUG (phone size): the success screen is a react-modal-sheet bottom sheet (z-index 9999,
    // components/modal/share-post.tsx) and the "Make this story public?" AlertDialog opened by
    // its Copy button is z-[130] (features/sharing/use-public-share-gate.tsx), so the dialog
    // opens hidden behind the sheet: Copy looks dead and neither "Keep private" nor
    // "Make public and copy" can be tapped.
    test.skip(test.info().project.name !== "mobile-web", "phone-size layout only");
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    const { token } = await readyMember(page, request, "share-sheet");
    const title = `Sheet share ${Date.now()}`;
    await openComposer(page);
    await titleField(page).fill(title);
    await bodyField(page).fill("Tap copy on a phone.");
    await publish(page);
    await expect(page.getByText(/Story published/i)).toBeVisible();
    await page.getByRole("button", { name: "Copy story link" }).click();
    await expect(page.getByRole("alertdialog", { name: "Make this story public?" })).toBeAttached();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${SHOTS}/mobile-make-public-hidden.png` });
    await page.getByRole("button", { name: "Keep private" }).click({ timeout: 5_000 });
    const story = await findStory(request, token, title);
    expect(await publicStatus(request, story._id)).toBe(404);
  });

  test("unpublishing through the Share dialog closes the public link", async ({ page, request, browser }) => {
    const { token } = await readyMember(page, request, "share-unpub");
    const title = `Unpublish me ${Date.now()}`;
    await writeStory(page, title, "Briefly public.");
    const story = await findStory(request, token, title);
    await api(request, "put", `/memories/${story._id}`, { token, data: { visibility: "everyone" } });
    expect(await publicStatus(request, story._id)).toBe(200);

    await openStory(page, story._id);
    await page.getByRole("button", { name: "Story actions" }).last().click();
    await page.getByRole("menuitem", { name: "Share story" }).click();
    await expect(page.getByText(/Share this Story/i).first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/share-dialog-public.png` });
    // Pick "Private" in the audience control.
    await page.getByRole("button", { name: /Visible to everyone/ }).or(page.getByRole("button", { name: /Who can see this story/ })).first().click();
    await page.getByRole("dialog", { name: "Sharing options" }).getByRole("option", { name: /^Private/ }).click();
    await expect(toast(page, "Story visibility updated")).toBeVisible();
    expect(await publicStatus(request, story._id)).toBe(404);

    const anon = await browser.newContext();
    const anonPage = await anon.newPage();
    await anonPage.goto(`/post/${story._id}`);
    await expect(anonPage.getByRole("heading", { name: /isn.t available/i })).toBeVisible();
    await anon.close();
  });

  test("another member cannot read a private story by its id", async ({ page, request, browser }) => {
    const { token } = await readyMember(page, request, "owner");
    const title = `Private diary ${Date.now()}`;
    await writeStory(page, title, "Secret words nobody else should read.");
    const story = await findStory(request, token, title);

    const otherContext = await browser.newContext();
    const otherPage = await otherContext.newPage();
    const other = await readyMember(otherPage, request, "intruder");

    // API, with the other member's token.
    const read = await api(request, "get", `/memories/${story._id}`, { token: other.token });
    expect(read.status).toBe(404);
    expect(JSON.stringify(read.body)).not.toContain("Secret words");
    for (const path of [`/memories/${story._id}/attachments`, `/memories/public/${story._id}`]) {
      const r = await api(request, "get", path, { token: other.token });
      expect(r.status, path).toBeGreaterThanOrEqual(400);
      expect(JSON.stringify(r.body)).not.toContain("Secret words");
    }
    // Nor change or delete it.
    const put = await api(request, "put", `/memories/${story._id}`, { token: other.token, data: { visibility: "everyone" } });
    expect(put.status).toBeGreaterThanOrEqual(400);
    const del = await api(request, "delete", `/memories/${story._id}`, { token: other.token, data: {} });
    expect(del.status).toBeGreaterThanOrEqual(400);
    expect(await publicStatus(request, story._id)).toBe(404);

    // UI, by URL.
    for (const url of [`/stories/${story._id}`, `/post/${story._id}`]) {
      await otherPage.goto(url);
      await otherPage.waitForTimeout(2500);
      await expect(otherPage.getByText("Secret words nobody else should read.")).toHaveCount(0);
    }
    await otherPage.screenshot({ path: `${SHOTS}/intruder-post.png` });
    await otherContext.close();
  });
});

// =====================================================================
// 6. Search, filters and empty state
// =====================================================================

test.describe("finding stories", () => {
  test("a brand-new member sees the empty state with a way to write @mobile", async ({ page, request }) => {
    const watch = watchForBreakage(page);
    await readyMember(page, request, "story-new");
    await page.goto("/stories");
    await expect(page.getByText("No stories yet")).toBeVisible();
    await expect(page.getByText("Start creating your first story to see it here.")).toBeVisible();
    await page.getByRole("tab", { name: /^All 0/ }).click();
    await page.getByRole("tab", { name: /^Bookmarked 0/ }).click();
    await expect(page.getByText("No bookmarked stories")).toBeVisible();
    await page.getByRole("tab", { name: /^Deleted 0/ }).click();
    await expect(page.getByText("No deleted stories")).toBeVisible();
    watch.assertClean();
  });

  test("bookmark filter and search find the right story", async ({ page, request }) => {
    test.setTimeout(120_000);
    const watch = watchForBreakage(page);
    const { token } = await readyMember(page, request, "story-find");
    const stamp = Date.now();
    await writeStory(page, `Zebra crossing ${stamp}`, "We met at the zebra crossing near the bakery.");
    await writeStory(page, `Apple orchard ${stamp}`, "Picking apples with my brother in autumn.");
    const zebra = await findStory(request, token, `Zebra crossing ${stamp}`);

    // Bookmark one through the menu; the Bookmarked filter shows only it.
    await page.goto("/stories");
    await expect(page.getByRole("tab", { name: /^All 2/ })).toBeVisible();
    await openStory(page, zebra._id);
    await page.getByRole("button", { name: "Story actions" }).last().click();
    await page.getByRole("menuitem", { name: "Add bookmark" }).click();
    await page.goto("/stories");
    await page.getByRole("tab", { name: /^Bookmarked 1/ }).click();
    await expect(page.getByText(`Zebra crossing ${stamp}`).first()).toBeVisible();
    await expect(page.getByText(`Apple orchard ${stamp}`)).toHaveCount(0);

    // Search by a word from the body.
    await page.getByRole("tab", { name: /^All 2/ }).click();
    await page.getByRole("button", { name: "Search memories" }).first().click();
    const box = page.getByRole("textbox", { name: "Search memories" }).or(page.getByPlaceholder(/search/i)).first();
    await box.fill("orchard");
    await expect(page.getByText(new RegExp(`Apple\\s*orchard\\s*${stamp}`)).first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/1 result/i)).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/search.png` });
    watch.assertClean();
  });
});
