import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithProviders } from "@/test";
import type { IMemory, IPagination } from "@/utility/interface";
import StoriesGrid from "./grid";

const isIntersecting = vi.hoisted(() => ({ value: true }));

vi.mock("@/hooks/use-intersection-observer", () => ({
  default: () => isIntersecting.value,
}));

const memory = {
  _id: "memory-1",
  title: "First memory",
  body: "A memory preview",
  user: "user-1",
  attachments: [],
  tags: [],
  type: "story",
  status: "published",
  level: 0,
  refrence: "",
  last_opened: "2026-09-23T00:00:00.000Z",
  created_at: "2026-09-23T00:00:00.000Z",
  updated_at: "2026-09-23T00:00:00.000Z",
} satisfies IMemory;

function pagination(hasNextPage: boolean): IPagination<IMemory> {
  return {
    docs: [memory],
    hasNextPage,
    hasPrevPage: false,
    limit: 20,
    nextPage: hasNextPage ? 2 : null,
    page: 1,
    pagingCounter: 1,
    prevPage: null,
    totalDocs: hasNextPage ? 40 : 1,
    totalPages: hasNextPage ? 2 : 1,
  };
}

describe("StoriesGrid", () => {
  it("uses a video poster in the story card", () => {
    const data = { ...pagination(false), docs: [{ ...memory, attachments: [{ _id: "video-1", name: "clip.mov", type: "video/quicktime", url: "/clip.mov", thumbnail: "/clip-poster.jpg", size: 100 }] }] };
    renderWithProviders(<StoriesGrid data={data} />, { route: "/stories", auth: true });
    expect(screen.getByRole("img", { name: memory.title })).toHaveAttribute("src", "/clip-poster.jpg");
  });

  it("shows a decoded video frame when a story has no poster or MIME type", () => {
    const data = { ...pagination(false), docs: [{ ...memory, attachments: [{ _id: "video-1", name: "clip.mov", url: "/clip.mov", size: 100 }] }] };
    renderWithProviders(<StoriesGrid data={data} />, { route: "/stories", auth: true });
    const video = screen.getByLabelText(memory.title) as HTMLVideoElement;
    Object.defineProperty(video, "duration", { value: 6 });
    fireEvent.loadedMetadata(video);
    expect(video.tagName).toBe("VIDEO");
    expect(video.currentTime).toBeGreaterThan(0);
    expect(video.muted).toBe(true);
  });
  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", {
      configurable: true,
      writable: true,
      value: 1280,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("keeps the load sentinel mounted during the initial request", () => {
    const { container } = renderWithProviders(
      <StoriesGrid
        {...({
          data: undefined,
          hasMore: false,
          isLoadingMore: true,
          onLoadMore: vi.fn(),
        } as React.ComponentProps<typeof StoriesGrid>)}
      />,
      { route: "/stories", auth: true },
    );

    expect(
      container.querySelector('[data-slot="stories-grid-load-more"]'),
    ).toBeInTheDocument();
  });

  it("loads the next page when the end sentinel enters view", () => {
    const onLoadMore = vi.fn();

    renderWithProviders(
      <StoriesGrid
        {...({
          data: pagination(true),
          hasMore: true,
          isLoadingMore: false,
          onLoadMore,
        } as React.ComponentProps<typeof StoriesGrid>)}
      />,
      { route: "/stories", auth: true },
    );

    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });

  it("shows the end marker when every page has loaded", () => {
    renderWithProviders(
      <StoriesGrid
        {...({
          data: pagination(false),
          hasMore: false,
          isLoadingMore: false,
          onLoadMore: vi.fn(),
        } as React.ComponentProps<typeof StoriesGrid>)}
      />,
      { route: "/stories", auth: true },
    );

    expect(screen.getByText("End of items")).toBeVisible();
  });

  it.each([
    [390, 2],
    [700, 2],
    [1024, 3],
    [1920, 3],
  ])("at a %ipx viewport uses %i masonry columns, as many as fit the page column", (width, columns) => {
    window.innerWidth = width;
    const { container } = renderWithProviders(
      <StoriesGrid data={pagination(false)} />,
      { route: "/stories", auth: true },
    );

    const loadMore = container.querySelector(
      '[data-slot="stories-grid-load-more"]',
    );
    expect(loadMore?.previousElementSibling?.children).toHaveLength(columns);
  });

  it("uses 16px corners on phone cards", () => {
    window.innerWidth = 390;
    const { container } = renderWithProviders(
      <StoriesGrid data={pagination(false)} />,
      { route: "/stories", auth: true },
    );

    expect(container.querySelector('[data-slot="story-text-card"]')).toHaveClass("rounded-2xl");
  });

  it("keeps media-card hover chrome minimal and shows the attachment count", () => {
    const multiMediaMemory: IMemory = {
      ...memory,
      attachments: Array.from({ length: 3 }, (_, index) => ({
        _id: `attachment-${index + 1}`,
        name: `photo-${index + 1}.jpg`,
        size: 1024,
        type: "image/jpeg",
        url: `/photo-${index + 1}.jpg`,
      })),
    };
    const data = {
      ...pagination(false),
      docs: [multiMediaMemory],
    };
    const { container } = renderWithProviders(<StoriesGrid data={data} />, {
      route: "/stories",
      auth: true,
    });

    expect(screen.getByText("1/3")).toBeVisible();
    expect(screen.queryByText("Open story")).not.toBeInTheDocument();

    const overlay = container.querySelector(
      '[data-slot="story-hover-overlay"]',
    );
    expect(overlay).toHaveClass("bg-black/20");
    expect(overlay).not.toHaveClass("bg-gradient-to-t");

    expect(
      container.querySelector('[data-slot="story-card-menu"]'),
    ).not.toHaveClass("shadow-lg");

    const captionRow = container.querySelector(
      '[data-slot="story-card-caption"]',
    );
    const caption = captionRow?.querySelector("p");
    const meta = captionRow?.querySelectorAll("p")[1];
    const menu = captionRow?.querySelector('[data-slot="story-card-menu"]');
    const menuTrigger = screen.getByRole("button", { name: "Story actions" });

    expect(captionRow).toHaveClass("gap-3");
    expect(caption).toHaveClass("truncate", "text-left", "font-semibold");
    expect(meta).toHaveTextContent("Sep 23, 2026");
    expect(menu).toBeInTheDocument();
    expect(menuTrigger).toHaveAttribute("data-variant", "ghost");
    expect(menuTrigger.querySelector(".lucide-ellipsis")).toBeInTheDocument();
  });

  it("puts a text card's actions in its corner instead of repeating the title below", () => {
    const { container } = renderWithProviders(<StoriesGrid data={pagination(false)} />, {
      route: "/stories",
      auth: true,
    });

    expect(container.querySelector('[data-slot="story-card-caption"]')).toBeNull();
    expect(screen.getAllByText(memory.title)).toHaveLength(1);
    expect(container.querySelector('[data-slot="story-card-menu"]')).toHaveClass("absolute");
    expect(screen.getByRole("button", { name: "Story actions" })).toBeInTheDocument();
  });

  it("shows text-only card body without tags or the AI summary", () => {
    const textMemory: IMemory = {
      ...memory,
      summary: "An AI-generated summary that should stay out of the preview.",
      topics: ["Family", "Tradition"],
    };
    const data = {
      ...pagination(false),
      docs: [textMemory],
    };
    renderWithProviders(<StoriesGrid data={data} />, {
      route: "/stories",
      auth: true,
    });

    expect(screen.getByText("A memory preview")).toBeInTheDocument();
    expect(screen.queryByText("#Family")).not.toBeInTheDocument();
    expect(screen.queryByText("#Tradition")).not.toBeInTheDocument();

    expect(
      screen.queryByText(/AI-generated summary that should stay out/),
    ).not.toBeInTheDocument();
  });

  it("sizes a text card by its words, with the date at its foot", () => {
    const { container } = renderWithProviders(
      <StoriesGrid data={pagination(false)} />,
      { route: "/stories", auth: true },
    );

    const card = container.querySelector('[data-slot="story-text-card"]');
    expect(card?.className).not.toMatch(/aspect-|min-h-/);
    expect(container.querySelector('[data-slot="story-text-body"]')).toHaveClass("line-clamp-6");
    expect(card).toHaveTextContent("Sep 23, 2026");
  });

  it("leaves out the body of a story with only a title", () => {
    const { container } = renderWithProviders(
      <StoriesGrid data={{ ...pagination(false), docs: [{ ...memory, body: "<p></p>" }] }} />,
      { route: "/stories", auth: true },
    );

    expect(container.querySelector('[data-slot="story-text-body"]')).toBeNull();
  });

  it("gives a recording the text card's layout: title inside, then the recording, then the date", () => {
    const voice = {
      ...memory,
      title: "Reminder: call mom Thursday",
      body: "",
      attachments: [{ _id: "rec-1", name: "voice-call-abc123.wav", type: "audio/wav", url: "/rec.wav", duration: 12, size: 100 }],
    };
    const { container } = renderWithProviders(
      <StoriesGrid data={{ ...pagination(false), docs: [voice] }} />,
      { route: "/stories", auth: true },
    );

    const card = container.querySelector('[data-slot="story-text-card"]');
    expect(card).toHaveTextContent(voice.title);
    expect(card?.querySelector('[data-slot="recording-strip"]')).toHaveTextContent("00:00:12");
    expect(card).toHaveTextContent("Sep 23, 2026");
    expect(container.querySelector('[data-slot="story-card-caption"]')).toBeNull();
    expect(container.querySelector('[data-slot="story-card-menu"]')).toHaveClass("absolute");
  });

  it("shows a recorded conversation as a recording, not its transcript, and opens it as one", () => {
    const call = {
      ...memory,
      title: "Conversation with Memento · Nov 11, 2026",
      body: "<p><strong>Memento</strong> Hi there</p><p><strong>You</strong> Hello</p>",
      attachments: [{ _id: "call-1", name: "voice_call_1762870000000.m4a", type: "audio/m4a", url: "/call.m4a", duration: 754, size: 100 }],
    };
    renderWithProviders(<StoriesGrid data={{ ...pagination(false), docs: [call] }} />, { route: "/stories", auth: true });
    expect(screen.getByRole("link", { name: `Open recording: ${call.title}, 00:12:34` })).toBeInTheDocument();
    expect(screen.queryByText("Hi there")).not.toBeInTheDocument();
  });

  it("shows a voice note with written words as a story, as on mobile", () => {
    const note = {
      ...memory,
      body: "<p>What I said at the beach</p>",
      attachments: [{ _id: "note-1", name: "recording-1762870000000.webm", type: "audio/webm", url: "/note.webm", duration: 12, size: 100 }],
    };
    renderWithProviders(<StoriesGrid data={{ ...pagination(false), docs: [note] }} />, { route: "/stories", auth: true });
    expect(screen.getByRole("link", { name: `Open story: ${memory.title}` })).toBeInTheDocument();
    expect(screen.getByText("What I said at the beach")).toBeInTheDocument();
  });

  it("gives every card without a thumbnail the neutral fill", () => {
    const { container } = renderWithProviders(
      <StoriesGrid data={pagination(false)} />,
      { route: "/stories", auth: true },
    );

    expect(
      container.querySelector('[data-slot="story-text-card"]'),
    ).toHaveClass("bg-fill-neutral-weak");
  });

  it("gives text, photo and recording cards the same border", () => {
    const docs: IMemory[] = [
      memory,
      { ...memory, _id: "photo", attachments: [{ _id: "img", name: "a.jpg", type: "image/jpeg", url: "/a.jpg", size: 1 }] },
      { ...memory, _id: "rec", body: "", attachments: [{ _id: "aud", name: "a.m4a", type: "audio/mp4", url: "/a.m4a", size: 1, duration: 12 }] },
    ];
    const { container } = renderWithProviders(
      <StoriesGrid data={{ ...pagination(false), docs }} />,
      { route: "/stories", auth: true },
    );

    const cards = [...container.querySelectorAll("article a > div > div:first-child")];
    expect(cards).toHaveLength(3);
    for (const card of cards) {
      expect(card).toHaveClass("border", "border-stroke-neutral-weak");
      expect(card).not.toHaveClass("border-0");
    }
  });

  it("shows the card's focus ring for keyboard focus only", () => {
    renderWithProviders(<StoriesGrid data={pagination(false)} />, {
      route: "/stories",
      auth: true,
    });

    const link = screen.getByRole("link", {
      name: `Open story: ${memory.title}`,
    });

    expect(link).toHaveClass("outline-none", "focus-visible:ring-2");
    expect(link.closest("article")?.className).not.toContain("focus-within");
  });

});
