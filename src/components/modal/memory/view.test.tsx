import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { Editor } from "@tiptap/core";
import userEvent from "@testing-library/user-event";
import { useLocation } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test";
import { server } from "@/test/mocks/server";
import type { IMemory, IOnUploadPayload } from "@/utility/interface";
import Modal from "@/components/modal";
import { useModal } from "@/hooks/use-modal";
import { ViewMemory } from "./view";
import calendarIcon from "@/assets/icon/uim_calendar.svg";

vi.mock("@/hooks/use-voice-capture", () => ({
  useVoiceCapture: ({
    onAudio,
  }: {
    onAudio: (file: File, durationSeconds: number) => void;
  }) => ({
    phase: "recording",
    seconds: 12,
    levels: [],
    error: "",
    canRetry: false,
    start: vi.fn(),
    cancel: vi.fn(),
    togglePause: vi.fn(),
    retry: vi.fn(),
    stop: () =>
      onAudio(new File(["voice"], "voice.webm", { type: "audio/webm" }), 12),
  }),
}));

vi.mock("./recorder-modal", () => ({
  VideoRecorderModal: ({
    data,
  }: {
    data: { onFinish: (file: File) => void };
  }) => {
    const { close } = useModal();
    return (
      <button
        onClick={() => {
          data.onFinish(
            new File(["video"], "video.webm", { type: "video/webm" }),
          );
          close?.("video-recorder");
        }}
      >
        Finish video recording
      </button>
    );
  },
}));

vi.mock("./create/file-thumbnails", () => ({
  FileThumbnails: ({
    files,
    onRemove,
  }: {
    files: IOnUploadPayload[];
    onRemove: (id: string) => void;
  }) => (
    <div data-testid="file-thumbnails">
      {files.map((file) => (
        <button key={file.id} onClick={() => onRemove(file.id)}>
          Remove {file.uploadedFile?.name}
        </button>
      ))}
    </div>
  ),
}));

const story = {
  _id: "memory-1",
  title: "Sunday dinner",
  body: "<p>At home with everyone.</p>",
  user: "mock-user",
  attachments: [],
  tags: ["family"],
  type: "story",
  status: "active",
  level: 0,
  refrence: "",
  last_opened: "2026-09-20T12:00:00.000Z",
  created_at: "2026-09-20T12:00:00.000Z",
  updated_at: "2026-09-20T12:00:00.000Z",
  visibility: "private",
  groups: [],
  beneficiaries: [],
} satisfies IMemory;

const createRange = document.createRange.bind(document);

/** Discuss and Story details live in the reader's ••• menu. */
async function chooseStoryAction(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("button", { name: "Story actions" }));
  await user.click(await screen.findByRole("menuitem", { name }));
}

function renderStory() {
  return renderWithProviders(
    <ViewMemory
      data={{ memoryId: story._id, memory: story }}
      isMobile={false}
    />,
    { auth: true },
  );
}

function StoryModalHarness() {
  const { open } = useModal();
  return (
    <>
      <button
        type="button"
        onClick={() => open?.("view-memory", { memory: story })}
      >
        Open story
      </button>
      <Modal />
    </>
  );
}

function DiscussionRouteProbe() {
  const location = useLocation();
  return (
    <output data-testid="discussion-route">
      {JSON.stringify({ pathname: location.pathname, state: location.state })}
    </output>
  );
}

describe("ViewMemory", () => {
  it("opens a recorded voice-mode call straight to its player instead of the story page", async () => {
    const call = {
      ...story,
      title: "Testing the new voice mode",
      body: "<p><strong>You</strong> Hi, can you hear me</p><p><strong>Memento</strong> I can hear you well.</p>",
      capture_source: "voice_call" as const,
      attachments: [{ _id: "call-audio", name: "voice-call-abc123.wav", type: "audio/wav", url: "/call.wav", size: 10 }],
    };
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json({ success: true, data: call }),
      ),
    );
    function Stack() {
      const { state, open } = useModal();
      return (
        <>
          <button type="button" onClick={() => open?.("view-memory", { memory: call })}>Open call</button>
          <output data-testid="modal-stack">{state.map((entry) => entry.name).join(",")}</output>
          {state[0]?.name === "view-memory" ? <ViewMemory data={{ memory: call }} isMobile={false} /> : null}
        </>
      );
    }
    renderWithProviders(<Stack />, { auth: true });

    fireEvent.click(screen.getByRole("button", { name: "Open call" }));

    await waitFor(() => expect(screen.getByTestId("modal-stack")).toHaveTextContent(/^file-preview$/));
    expect(screen.queryByRole("button", { name: "Edit story" })).not.toBeInTheDocument();
  });

  it("doesn't open the player again while the story closes behind it", async () => {
    const call = {
      ...story,
      capture_source: "voice_call" as const,
      attachments: [{ _id: "call-audio", name: "voice-call-abc123.wav", type: "audio/wav", url: "/call.wav", size: 10 }],
    };
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json({ success: true, data: call }),
      ),
    );
    function Host() {
      const { state, open } = useModal();
      return (
        <>
          <button type="button" onClick={() => open?.("view-memory", { memory: call })}>Open call</button>
          <output data-testid="modal-stack">{state.map((entry) => entry.name).join(",")}</output>
          <Modal />
        </>
      );
    }
    renderWithProviders(<Host />, { auth: true });
    fireEvent.click(screen.getByRole("button", { name: "Open call" }));
    await waitFor(() => expect(screen.getByTestId("modal-stack")).toHaveTextContent("file-preview"));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 300)); });
    expect(screen.getByTestId("modal-stack")).toHaveTextContent(/^file-preview$/);
  });

  it("preserves saved story links in reading and editing modes", async () => {
    const user = userEvent.setup();
    const linkedStory = {
      ...story,
      body: '<p>Story with <a href="https://example.com/story" class="text-blue-6 underline">a saved link</a>.</p>',
    };
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json({ success: true, data: linkedStory }),
      ),
    );
    renderWithProviders(<ViewMemory data={{ memory: linkedStory }} />, {
      auth: true,
    });
    const link = await screen.findByRole("link", { name: "a saved link" });
    expect(link).toHaveAttribute("href", "https://example.com/story");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    const editorLink = screen.getByRole("link", { name: "a saved link" });
    expect(editorLink).toHaveAttribute("href", "https://example.com/story");
  });

  it("shows Edit as the app's pencil pill and discusses the story from the menu", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <StoryModalHarness />
        <DiscussionRouteProbe />
      </>,
      { auth: true },
    );
    await user.click(screen.getByRole("button", { name: "Open story" }));
    const edit = screen.getByRole("button", { name: "Edit story" });
    expect(edit).toHaveAttribute("data-variant", "pebble");
    expect(edit).toHaveTextContent(/^Edit$/);
    expect(edit.querySelector(".lucide-pencil")).toBeInTheDocument();
    await chooseStoryAction(user, "Discuss in chat");
    expect(screen.getByTestId("discussion-route")).toHaveTextContent(
      JSON.stringify({
        pathname: "/chat",
        state: {
          chatOpener: { kind: "story", story: "memory-1" },
          overviewDiscussion: "Sunday dinner\n\nAt home with everyone.",
        },
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Edit story" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("keeps Discuss out of the editing actions", async () => {
    const user = userEvent.setup();
    renderStory();
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    expect(
      screen.queryByRole("button", { name: "Discuss" }),
    ).not.toBeInTheDocument();
  });

  it("shows the Add Story calendar and media controls when editing", async () => {
    const user = userEvent.setup();
    renderStory();
    const date = screen.getByText("Sep 20, 2026");
    expect(date.parentElement?.querySelector("img")).toHaveAttribute(
      "src",
      calendarIcon,
    );
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    expect(
      screen.getByRole("button", { name: "Record audio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Record video" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Insert emoji" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add attachment" }));
    for (const name of ["Photos", "Videos", "Audio", "Documents"]) {
      expect(screen.getByRole("menuitem", { name })).toBeInTheDocument();
    }
    await user.keyboard("{Escape}");
    expect(
      screen.getByRole("button", { name: "Save changes" }),
    ).toBeInTheDocument();
  });

  it("uploads an edit attachment and saves its ID with the story", async () => {
    let saved: unknown;
    server.use(
      http.put(
        "http://localhost:3000/api/memories/memory-1",
        async ({ request }) => {
          saved = await request.json();
          return HttpResponse.json({ success: true, data: story });
        },
      ),
    );
    const user = userEvent.setup();
    renderStory();
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    await user.upload(
      screen.getByLabelText("Upload photos"),
      new File(["image"], "photo.png", { type: "image/png" }),
    );
    await screen.findByRole("button", { name: "Remove mock-upload.png" });
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Save changes" }),
      ).toBeEnabled(),
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByRole("button", { name: "Edit story" });
    expect(saved).toEqual({ attachments: ["mock-file-id"] });
  });

  it.each([
    [
      "Record audio",
      "Stop recording",
      "voice.webm",
      "audio/webm",
      "12",
    ],
    [
      "Record video",
      "Finish video recording",
      "video.webm",
      "video/webm",
      null,
    ],
  ])(
    "adds a recording using %s and keeps editing after the recorder closes",
    async (control, finish, name, type, duration) => {
      let saved: unknown;
      let uploadedDuration: FormDataEntryValue | null = null;
      server.use(
        http.post(
          "http://localhost:3000/api/files/upload",
          async ({ request }) => {
            const form = await request.formData();
            uploadedDuration = form.get("duration");
            expect((form.get("file") as File).type).toBe(type);
            return HttpResponse.json({
              success: true,
              data: {
                _id: "recording-id",
                name,
                type,
                size: 5,
                url: "https://example.com/recording.webm",
              },
            });
          },
        ),
        http.put(
          "http://localhost:3000/api/memories/memory-1",
          async ({ request }) => {
            saved = await request.json();
            return HttpResponse.json({ success: true, data: story });
          },
        ),
      );
      const user = userEvent.setup();
      renderWithProviders(<StoryModalHarness />, { auth: true });
      await user.click(screen.getByRole("button", { name: "Open story" }));
      await user.click(screen.getByRole("button", { name: "Edit story" }));
      await user.click(screen.getByRole("button", { name: control }));
      await user.click(await screen.findByRole("button", { name: finish }));
      await screen.findByRole("button", { name: `Remove ${name}` });
      expect(uploadedDuration).toBe(duration);
      expect(screen.getByRole("textbox", { name: "Story title" })).toHaveValue(
        story.title,
      );
      await user.click(screen.getByRole("button", { name: "Save changes" }));
      await screen.findByRole("button", { name: "Edit story" });
      expect(saved).toEqual({ attachments: ["recording-id"] });
    },
  );

  it("blocks saving while an attachment uploads and allows discarding it", async () => {
    let finishUpload!: () => void;
    const pendingUpload = new Promise<void>((resolve) => {
      finishUpload = resolve;
    });
    server.use(
      http.post("http://localhost:3000/api/files/upload", async () => {
        await pendingUpload;
        return HttpResponse.json({
          success: true,
          data: {
            _id: "late-file",
            name: "photo.png",
            type: "image/png",
            size: 5,
            url: "https://example.com/photo.png",
          },
        });
      }),
    );
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open story" }));
    await user.click(await screen.findByRole("button", { name: "Edit story" }));
    await user.upload(
      screen.getByLabelText("Upload photos"),
      new File(["image"], "photo.png", { type: "image/png" }),
    );
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Close story" }));
    await user.click(screen.getByRole("button", { name: "Discard changes" }));
    await waitFor(() =>
      expect(
        screen.queryByTestId("desktop-journal-shell"),
      ).not.toBeInTheDocument(),
    );
    // The upload finishing after the story closed must not reopen or break anything.
    finishUpload();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Open story" })).toBeVisible(),
    );
    expect(
      screen.queryByRole("dialog", { name: "View Story" }),
    ).not.toBeInTheDocument();
  });

  it("closes the recorder with Escape and preserves the edit draft", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open story" }));
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    await user.type(
      screen.getByRole("textbox", { name: "Story title" }),
      " together",
    );
    await user.click(screen.getByRole("button", { name: "Record audio" }));
    expect(
      screen.getByRole("button", { name: "Stop recording" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("button", { name: "Stop recording" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Story title" })).toHaveValue(
      "Sunday dinner together",
    );
    expect(
      screen.queryByRole("dialog", { name: "Discard unsaved changes?" }),
    ).not.toBeInTheDocument();
  });

  beforeEach(() => {
    // ProseMirror needs selection geometry, which JSDOM does not implement.
    vi.spyOn(document, "createRange").mockImplementation(() => {
      const range = createRange();
      range.getClientRects = () => [] as unknown as DOMRectList;
      range.getBoundingClientRect = () => new DOMRect(0, 0, 0, 0);
      return range;
    });
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json({ success: true, data: story }),
      ),
    );
  });
  afterEach(() => vi.restoreAllMocks());

  it("refreshes a pending quick note to show its completed title and tags", async () => {
    let complete = false;
    let reads = 0;
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () => {
        reads += 1;
        return HttpResponse.json({
          success: true,
          data: {
            ...story,
            title: complete ? "Sunday dinner" : "Thought",
            tags: complete ? ["family"] : [],
            capture_source: "quick",
            enrichment_status: complete ? "complete" : "pending",
          },
        });
      }),
    );
    renderWithProviders(
      <>
        <ViewMemory data={{ memoryId: story._id }} />
        <Modal />
      </>,
      { auth: true },
    );
    expect(
      await screen.findByRole("heading", { name: "Thought" }),
    ).toBeInTheDocument();
    complete = true;
    expect(
      await screen.findByRole(
        "heading",
        { name: "Sunday dinner" },
        { timeout: 6000 },
      ),
    ).toBeInTheDocument();
    await chooseStoryAction(userEvent.setup(), "Edit details");
    expect(
      await screen.findByRole("dialog", { name: "Story details" }),
    ).toHaveTextContent("#family");
    expect(reads).toBeGreaterThan(1);
  }, 15000);

  it("opens a story in the centered overlay in read-only mode", async () => {
    renderStory();

    expect(screen.getByTestId("desktop-journal-shell")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "View Story" })).toHaveAttribute(
      "data-story-presentation",
      "overlay-b",
    );
    expect(
      screen.queryByTestId("desktop-story-environment"),
    ).not.toBeInTheDocument();
    expect(
      await screen.findByRole("heading", { name: "Sunday dinner" }),
    ).toBeInTheDocument();
    expect(screen.getByText("At home with everyone.")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Sunday dinner" }).closest("section"),
    ).toHaveClass("pl-4");
    expect(
      screen.getByRole("button", { name: "Edit story" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Save changes" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Story title" }),
    ).not.toBeInTheDocument();
  });

  it("opens one Story details window from the menu without closing the story", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open story" }));
    expect(screen.queryByRole("button", { name: "Details" })).not.toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Story actions" }));
    expect(screen.queryByRole("menuitem", { name: "Story details" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Edit details" }));
    const details = await screen.findByRole("dialog", { name: "Story details" });
    expect(within(details).getByText("Who can see this story?")).toBeInTheDocument();
    expect(within(details).getByPlaceholderText("Manually add tags or click to autogenerate")).toBeInTheDocument();
    await user.click(within(details).getByRole("button", { name: "Dismiss" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "Story details" })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("dialog", { name: "View Story" })).toBeInTheDocument();
  });

  it("keeps the header simple and offers the mobile app's story options", async () => {
    const user = userEvent.setup();
    renderStory();
    const header = screen.getByLabelText("Story navigation");
    expect(header).not.toHaveTextContent("#family");
    expect(header).toHaveTextContent("1 min read");
    expect(header).toHaveTextContent("Edit");
    expect(header).not.toHaveTextContent("Discuss");
    expect(
      screen.queryByRole("button", { name: "Share story" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Story actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Discuss in chat", "Share", "Copy link", "Add bookmark", "Edit details", "Delete story"]);
  });

  it("keeps media in the right column without an attachment count", async () => {
    const memory = {
      ...story,
      attachments: [
        {
          _id: "photo-1",
          name: "dinner.jpg",
          type: "image/jpeg",
          size: 10,
          url: "https://example.com/dinner.jpg",
        },
      ],
    };
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json({ success: true, data: memory }),
      ),
    );
    renderWithProviders(<ViewMemory data={{ memory }} />, { auth: true });
    expect(
      screen.getByRole("complementary", { name: "Story attachments" }),
    ).not.toHaveTextContent("1 attachment");
    expect(
      screen.getByRole("button", { name: "Open attachment 1: dinner.jpg" }),
    ).toBeInTheDocument();
  });

  it("preserves metadata edits after closing the details dialog", async () => {
    let saved: unknown;
    server.use(http.put("http://localhost:3000/api/memories/memory-1", async ({ request }) => {
      saved = await request.json();
      return HttpResponse.json({ success: true, data: story });
    }));
    const user = userEvent.setup();
    renderStory();
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    await user.click(screen.getByRole("button", { name: "Details" }));
    await user.type(screen.getByPlaceholderText("Manually add tags or click to autogenerate"), "dinner{Enter}");
    await user.click(screen.getByRole("button", { name: "Who can see this story?" }));
    await user.click(screen.getByRole("option", { name: /Everyone/ }));
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Story Details" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByRole("button", { name: "Edit story" });
    expect(saved).toEqual({ tags: ["family", "dinner"], visibility: "everyone" });
  });

  it("closes the view overlay with Escape", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open story" }));
    expect(
      screen.getByRole("dialog", { name: "View Story" }),
    ).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("dialog", { name: "View Story" }),
    ).not.toBeInTheDocument();
  });

  it("switches the same journal into editing mode with only Save and close", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open story" }));
    const shell = await screen.findByTestId("desktop-journal-shell");

    await user.click(await screen.findByRole("button", { name: "Edit story" }));
    expect(screen.getByTestId("desktop-journal-shell")).toBe(shell);
    expect(
      screen.queryByRole("button", { name: "Cancel editing" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();

    const title = screen.getByRole("textbox", { name: "Story title" });
    await user.clear(title);
    await user.type(title, "Changed locally");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Close story" }));
    expect(
      screen.getByRole("dialog", { name: "Discard story changes?" }),
    ).toHaveClass("z-[310]");
    await user.click(screen.getByRole("button", { name: "Discard changes" }));

    expect(
      screen.queryByRole("dialog", { name: "View Story" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByDisplayValue("Changed locally"),
    ).not.toBeInTheDocument();
  });

  it("closes an unchanged edit straight away", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open story" }));
    await user.click(await screen.findByRole("button", { name: "Edit story" }));
    await user.click(screen.getByRole("button", { name: "Close story" }));
    expect(
      screen.queryByRole("dialog", { name: "Discard story changes?" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: "View Story" }),
    ).not.toBeInTheDocument();
  });

  it("saves edits and returns the journal to read-only mode", async () => {
    let updateBody: Record<string, unknown> | undefined;
    server.use(
      http.put(
        "http://localhost:3000/api/memories/memory-1",
        async ({ request }) => {
          updateBody = (await request.json()) as Record<string, unknown>;
          return HttpResponse.json({
            success: true,
            data: { ...story, ...updateBody },
          });
        },
      ),
    );
    const user = userEvent.setup();
    renderStory();

    await user.click(await screen.findByRole("button", { name: "Edit story" }));
    const title = screen.getByRole("textbox", { name: "Story title" });
    await user.clear(title);
    await user.type(title, "Updated title");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByRole("heading", { name: "Updated title" }),
    ).toBeInTheDocument();
    expect(updateBody).toMatchObject({ title: "Updated title" });
    expect(
      screen.queryByRole("button", { name: "Save changes" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the working copy when saving fails", async () => {
    server.use(
      http.put("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json(
          { success: false, message: "Could not save your story." },
          { status: 500 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderStory();

    await user.click(await screen.findByRole("button", { name: "Edit story" }));
    const title = screen.getByRole("textbox", { name: "Story title" });
    await user.clear(title);
    await user.type(title, "Unsaved title");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByDisplayValue("Unsaved title"),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("button", { name: "Save changes" }),
    ).toBeEnabled();
  });

  it("protects unsaved edits before closing the story", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });

    await user.click(screen.getByRole("button", { name: "Open story" }));
    await user.click(await screen.findByRole("button", { name: "Edit story" }));
    await user.type(
      screen.getByRole("textbox", { name: "Story title" }),
      " changed",
    );
    await user.click(screen.getByRole("button", { name: "Close story" }));

    expect(
      screen.getByRole("dialog", { name: "Discard story changes?" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.getByRole("textbox", { name: "Story title" })).toHaveValue(
      "Sunday dinner changed",
    );
    await user.click(screen.getByRole("button", { name: "Close story" }));
    await user.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(
      screen.queryByRole("dialog", { name: "View Story" }),
    ).not.toBeInTheDocument();
  });

  it("does not mark an unchanged plain-text story as edited", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ViewMemory
        data={{ memory: { ...story, body: "At home with everyone." } }}
      />,
      { auth: true },
    );
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Save changes" }),
      ).toBeDisabled(),
    );
  });

  it.each([
    ["multi-line plain text", "At home with everyone.\nWe stayed late."],
    ["loosely formatted HTML", "<p>At home with everyone.</p>\n<p>We stayed <b>late</b>.</p>"],
  ])("does not mark an unchanged %s story as edited", async (_kind, body) => {
    // The story reloads from the server, so serve the same body there.
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json({ success: true, data: { ...story, body } }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ViewMemory data={{ memory: { ...story, body } }} />, {
      auth: true,
    });
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Save changes" }),
      ).toBeDisabled(),
    );
  });

  it("keeps a wrapped edit title visible after resizing", async () => {
    const user = userEvent.setup();
    renderStory();
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    const title = screen.getByRole("textbox", { name: "Story title" });
    Object.defineProperty(title, "scrollHeight", {
      configurable: true,
      value: 144,
    });
    fireEvent(window, new Event("resize"));
    expect(title).toHaveStyle({ height: "144px" });
  });

  it("saves changes made in the body editor", async () => {
    let savedBody = "";
    server.use(
      http.put(
        "http://localhost:3000/api/memories/memory-1",
        async ({ request }) => {
          savedBody = ((await request.json()) as { body: string }).body;
          return HttpResponse.json({
            success: true,
            data: { ...story, body: savedBody },
          });
        },
      ),
    );
    const user = userEvent.setup();
    const { baseElement } = renderStory();
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    const body = baseElement.querySelector('[contenteditable="true"]');
    expect(body).not.toBeNull();
    // Drive the real editor transaction; JSDOM has no selection geometry for typing.
    act(() =>
      (body as HTMLElement & { editor: Editor }).editor.commands.setContent(
        "<p>A changed story.</p>",
      ),
    );
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByRole("button", { name: "Edit story" }),
    ).toBeInTheDocument();
    expect(screen.getByText("A changed story.")).toBeInTheDocument();
    expect(savedBody).toContain("A changed story.");
    expect(
      screen.getByRole("button", { name: "Edit story" }),
    ).toBeInTheDocument();
  });

  it("saves attachment removal through the supported endpoint instead of an invalid update payload", async () => {
    const withFile = {
      ...story,
      attachments: [
        {
          _id: "file-1",
          name: "photo.jpg",
          url: "/photo.jpg",
          size: 12,
          type: "image/jpeg",
        },
      ],
    };
    let removed = false;
    server.use(
      http.get("http://localhost:3000/api/memories/memory-1", () =>
        HttpResponse.json({ success: true, data: withFile }),
      ),
      http.delete(
        "http://localhost:3000/api/memories/remove-file/file-1",
        () => {
          removed = true;
          return HttpResponse.json({ success: true });
        },
      ),
      http.put(
        "http://localhost:3000/api/memories/memory-1",
        async ({ request }) => {
          const payload = (await request.json()) as Record<string, unknown>;
          if ("removeAttachments" in payload)
            return HttpResponse.json({ success: false }, { status: 400 });
          return HttpResponse.json({ success: true });
        },
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ViewMemory data={{ memory: withFile }} />, {
      auth: true,
    });
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    await user.click(screen.getByRole("button", { name: "Remove photo.jpg" }));
    expect(removed).toBe(false);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByRole("button", { name: "Edit story" }),
    ).toBeInTheDocument();
    expect(removed).toBe(true);
  });

  it("dismisses the edit link control with Escape before closing the story", async () => {
    const user = userEvent.setup();
    renderWithProviders(<StoryModalHarness />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Open story" }));
    await user.click(screen.getByRole("button", { name: "Edit story" }));
    await user.click(screen.getByRole("button", { name: "Link" }));
    expect(screen.getByPlaceholderText("Enter URL...")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByPlaceholderText("Enter URL..."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "View Story" }),
    ).toBeInTheDocument();
  });
});
