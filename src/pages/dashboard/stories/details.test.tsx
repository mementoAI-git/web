import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import StoriesDetails from "./details";

vi.mock("@/hooks/use-store", () => ({
  useStore: () => ({ user: null, setHeaderTitle: vi.fn() }),
}));
const detail = vi.hoisted(() => ({prompt_type: undefined as string | undefined, error: undefined as unknown}));
vi.mock("swr", async (importOriginal) => ({
  ...(await importOriginal<typeof import("swr")>()),
  default: () =>
    detail.error
      ? { data: undefined, error: detail.error, isLoading: false }
      : { data: { data: { _id: "story-1", prompt_type: detail.prompt_type } }, isLoading: false },
}));

const openModal = vi.fn();
const closeModal = vi.fn();
const modals = vi.hoisted(() => ({ state: [] as { name: string }[] }));
vi.mock("@/hooks/use-modal", () => ({
  useModal: () => ({ open: openModal, close: closeModal, state: modals.state }),
}));
vi.mock("./index", () => ({ default: () => <div>Stories library</div> }));
vi.mock("./mobile-details", () => ({
  default: () => <div>Mobile story page</div>,
}));

beforeEach(() => {
  vi.clearAllMocks();
  detail.prompt_type = undefined;
  detail.error = undefined;
  modals.state = [];
  Object.defineProperty(window, "innerWidth", {
    configurable: true,
    writable: true,
    value: 1024,
  });
});

function renderStoryLink() {
  return render(
    <MemoryRouter initialEntries={["/stories/story-1"]}>
      <Routes>
        <Route path="/stories/:id" element={<StoriesDetails />} />
        <Route path="/chat/reflection/:id" element={<div>Reflection conversation</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("story links", () => {
  it("opens the standard desktop viewer above the stories library", () => {
    renderStoryLink();
    expect(openModal).toHaveBeenCalledWith("view-memory", {
      memoryId: "story-1",
    });
    expect(screen.getByText("Stories library")).toBeInTheDocument();
    expect(screen.queryByText("Mobile story page")).not.toBeInTheDocument();
  });
  it("keeps direct story links working on mobile", () => {
    window.innerWidth = 390;
    renderStoryLink();
    expect(screen.getByText("Mobile story page")).toBeInTheDocument();
    expect(openModal).not.toHaveBeenCalled();
  });
  it("switches to mobile presentation and closes the desktop viewer on resize", () => {
    renderStoryLink();
    window.innerWidth = 390;
    fireEvent(window, new Event("resize"));
    expect(screen.getByText("Mobile story page")).toBeInTheDocument();
    expect(closeModal).toHaveBeenCalledWith("view-memory");
  });
});

it("redirects an old reflection story link to its topic conversation", async () => {
  detail.prompt_type = "static";
  renderStoryLink();
  expect(await screen.findByText("Reflection conversation")).toBeVisible();
  expect(openModal).not.toHaveBeenCalled();
});

describe("a story that is gone", () => {
  it.each([390, 1024])("says a deleted story isn't available at %ipx, without opening the viewer", (width) => {
    window.innerWidth = width;
    detail.error = { httpStatus: 404, message: "Memory not found" };
    renderStoryLink();
    expect(screen.getByRole("heading", { name: "This story isn’t available" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to My Stories" })).toHaveAttribute("href", "/stories");
    expect(openModal).not.toHaveBeenCalled();
    expect(screen.queryByText("Stories library")).not.toBeInTheDocument();
  });

  it("still opens the viewer, with its retry, when loading fails for another reason", () => {
    detail.error = { httpStatus: 500, message: "Server error" };
    renderStoryLink();
    expect(openModal).toHaveBeenCalledWith("view-memory", { memoryId: "story-1" });
    expect(screen.queryByText("This story isn’t available")).not.toBeInTheDocument();
  });
});

describe("closing a story opened from another page", () => {
  function renderFrom(entries: string[]) {
    const tree = () => (
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        <Routes>
          <Route path="/overview" element={<div>Home page</div>} />
          <Route path="/stories" element={<div>Stories page</div>} />
          <Route path="/stories/:id" element={<StoriesDetails />} />
        </Routes>
      </MemoryRouter>
    );
    modals.state = [{ name: "view-memory" }];
    const view = render(tree());
    const show = (names: string[]) => {
      modals.state = names.map((name) => ({ name }));
      view.rerender(tree());
    };
    return { show, closeStory: () => show([]) };
  }

  it("returns to the page it came from", async () => {
    const { closeStory } = renderFrom(["/overview", "/stories/story-1"]);
    closeStory();
    expect(await screen.findByText("Home page")).toBeVisible();
  });

  it("stays put while the story hands over to its recording", async () => {
    const { show, closeStory } = renderFrom(["/overview", "/stories/story-1"]);
    show(["file-preview"]);
    expect(screen.getByText("Stories library")).toBeInTheDocument();
    closeStory();
    expect(await screen.findByText("Home page")).toBeVisible();
  });

  it("goes to Stories when the story link was opened directly", async () => {
    const { closeStory } = renderFrom(["/stories/story-1"]);
    closeStory();
    expect(await screen.findByText("Stories page")).toBeVisible();
  });
});
