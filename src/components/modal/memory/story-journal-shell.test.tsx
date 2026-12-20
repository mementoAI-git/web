import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test";
import albumArtwork from "@/assets/image/HD Album story bg memento.webp";
import pageArtwork from "@/assets/image/album-page-paper.webp";
import paperGrain from "@/assets/image/story-paper-grain.svg";
import ringArtwork from "@/assets/image/album-ring.webp";
import pageGrain from "@/assets/image/story-paper-grain-page.svg";
import { StoryJournalShell, STORY_PAPER_INSET } from "./story-journal-shell";

describe("StoryJournalShell paper texture", () => {
  it.each(["original", "overlay-b"] as const)(
    "adds faint decorative grain behind content in the light %s presentation",
    (presentation) => {
      localStorage.setItem("memento:theme", "light");
      renderWithProviders(
        <StoryJournalShell presentation={presentation}>
          <div data-testid="story-content" className="relative">Story content</div>
        </StoryJournalShell>,
      );

      const artwork = screen.getByTestId("desktop-album-artwork");
      const grain = screen.getByTestId("desktop-paper-grain");
      expect(grain).toHaveAttribute("alt", "");
      expect(grain).toHaveAttribute("aria-hidden", "true");
      expect(grain).toHaveClass("pointer-events-none", "absolute", "inset-0", "size-full", "object-cover", "object-left-top");
      expect(grain).toHaveStyle({ opacity: "0.1" });
      expect(artwork.nextElementSibling).toBe(grain);
      // The overlay's binder sits over the page, beneath the story.
      const next = presentation === "overlay-b" ? screen.getByTestId("desktop-binder") : grain;
      expect(next.nextElementSibling).toBe(screen.getByTestId("story-content"));
      if (presentation === "overlay-b") expect(grain.nextElementSibling).toBe(next);
    },
  );

  it.each(["original", "overlay-b"] as const)(
    "leaves the dark %s artwork without grain",
    (presentation) => {
      localStorage.setItem("memento:theme", "dark");
      renderWithProviders(
        <StoryJournalShell presentation={presentation}>
          <div>Story content</div>
        </StoryJournalShell>,
      );
      expect(screen.getByTestId("desktop-album-artwork")).toBeInTheDocument();
      expect(screen.queryByTestId("desktop-paper-grain")).not.toBeInTheDocument();
    },
  );

  it("binds the overlay page with three rings across a gap to the page behind", () => {
    localStorage.setItem("memento:theme", "light");
    renderWithProviders(
      <StoryJournalShell presentation="overlay-b">
        <div>Story content</div>
      </StoryJournalShell>,
    );
    expect(screen.getByTestId("desktop-album-artwork")).toHaveAttribute("src", pageArtwork);
    expect(screen.getByTestId("desktop-paper-grain")).toHaveAttribute("src", pageGrain);
    expect(STORY_PAPER_INSET).toBe("pl-[132px]");
    const binder = screen.getByTestId("desktop-binder");
    expect(binder.querySelector('[data-slot="binder-back-page"]')).not.toBeNull();
    expect(binder.querySelector('[data-slot="binder-gap"]')).not.toBeNull();
    const rings = binder.querySelectorAll('[data-slot="binder-ring"]');
    expect(rings).toHaveLength(3);
    rings.forEach((ring) => expect(ring).toHaveAttribute("src", ringArtwork));
  });

  it("keeps the full album with its spine for the original presentation", () => {
    localStorage.setItem("memento:theme", "light");
    renderWithProviders(
      <StoryJournalShell presentation="original">
        <div>Story content</div>
      </StoryJournalShell>,
    );
    expect(screen.getByTestId("desktop-album-artwork")).toHaveAttribute("src", albumArtwork);
    expect(screen.getByTestId("desktop-paper-grain")).toHaveAttribute("src", paperGrain);
    expect(screen.queryByTestId("desktop-binder")).not.toBeInTheDocument();
  });
});
