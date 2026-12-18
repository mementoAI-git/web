import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server } from "@/test/mocks/server";
import { renderWithProviders } from "@/test";
import ExportArchive from "./export-archive";

const API = "http://localhost:3000/api";
const progress = {
  stories_total: 3,
  stories_exported: 3,
  capsules_total: 0,
  capsules_exported: 0,
  attachments_total: 2,
  attachments_exported: 2,
};

describe("Export your archive", () => {
  it("creates the archive, waits until it's ready and starts the download", async () => {
    const clicked: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicked.push(this.href);
    });
    server.use(
      http.post(`${API}/exports/archive`, () =>
        HttpResponse.json({ success: true, data: { id: "exp-1", status: "pending", warnings: [] } }),
      ),
      http.get(`${API}/exports/archive/exp-1`, () =>
        HttpResponse.json({ success: true, data: { id: "exp-1", status: "complete", progress, warnings: [] } }),
      ),
      http.post(`${API}/exports/archive/exp-1/download`, () =>
        HttpResponse.json({
          success: true,
          data: { url: "https://files.example/archive.zip", filename: "memento-archive-exp-1.zip" },
        }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ExportArchive close={vi.fn()} />, { auth: true });

    expect(screen.getByRole("dialog", { name: "Export your archive" })).toHaveTextContent("Ready to prepare");
    await user.click(screen.getByRole("button", { name: "Create & download archive" }));

    expect(await screen.findByText("5 of 5 archive items prepared")).toBeInTheDocument();
    expect(clicked).toEqual(["https://files.example/archive.zip"]);
    expect(screen.getByRole("link", { name: /Download your archive/ })).toHaveAttribute(
      "href",
      "https://files.example/archive.zip",
    );
    expect(screen.getByRole("button", { name: "Export again" })).toBeEnabled();
    click.mockRestore();
  });

  it("says why when the archive fails", async () => {
    server.use(
      http.post(`${API}/exports/archive`, () =>
        HttpResponse.json({ success: true, data: { id: "exp-2", status: "pending", warnings: [] } }),
      ),
      http.get(`${API}/exports/archive/exp-2`, () =>
        HttpResponse.json({
          success: true,
          data: { id: "exp-2", status: "failed", progress, warnings: [], error: "Storage is unavailable." },
        }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<ExportArchive close={vi.fn()} />, { auth: true });
    await user.click(screen.getByRole("button", { name: "Create & download archive" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Storage is unavailable.");
  });
});
