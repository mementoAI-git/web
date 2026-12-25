import { expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test";
import { EnrichmentFieldDetail } from "./insight-detail";
import { ENRICHMENT_FIELDS } from "./enrichment-fields";

vi.mock("swr", async (importOriginal) => ({
  ...(await importOriginal<typeof import("swr")>()),
  default: () => ({ data: { data: { sources: [] } }, isLoading: false, error: undefined, mutate: vi.fn() }),
}));

it("says what the field is about under its name, with no summary box", () => {
  const field = ENRICHMENT_FIELDS[0];
  renderWithProviders(<EnrichmentFieldDetail field={field.key} onBack={vi.fn()} onView={vi.fn()} onReflect={vi.fn()} />, { auth: true });
  expect(screen.getByRole("heading", { level: 1, name: field.label })).toBeInTheDocument();
  // The description takes the subtitle's place, once; the old fixed line is gone.
  expect(screen.getAllByText(field.description)).toHaveLength(1);
  expect(screen.queryByText("Memories that shape this field")).not.toBeInTheDocument();
  expect(document.querySelector(".insights-note")).toBeNull();
  expect(screen.getByRole("button", { name: "Reflect on this" })).toBeInTheDocument();
});
