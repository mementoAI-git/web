import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders } from "@/test";
import albumArtwork from "@/assets/image/HD Album story bg memento.webp";
import ringPageArtwork from "@/assets/image/album-page-rings.webp";
import paperGrain from "@/assets/image/story-paper-grain.svg";
import ringPaperGrain from "@/assets/image/story-paper-grain-rings.svg";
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
      expect(grain.nextElementSibling).toBe(screen.getByTestId("story-content"));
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

  it("frames the overlay with the album page and its rings, without the leather spine", () => {
    localStorage.setItem("memento:theme", "light");
    renderWithProviders(
      <StoryJournalShell presentation="overlay-b">
        <div>Story content</div>
      </StoryJournalShell>,
    );
    expect(screen.getByTestId("desktop-album-artwork")).toHaveAttribute("src", ringPageArtwork);
    expect(screen.getByTestId("desktop-paper-grain")).toHaveAttribute("src", ringPaperGrain);
    expect(STORY_PAPER_INSET).toBe("pl-[128px]");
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
  });
});
