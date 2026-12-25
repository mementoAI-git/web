import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test";
import ErrorPage from "./error";


describe("ErrorPage", () => {
  const back = vi.fn();
  const assign = vi.fn();
  beforeEach(() => {
    back.mockClear();
    assign.mockClear();
    vi.spyOn(window.history, "back").mockImplementation(back);
    vi.stubGlobal("location", { ...window.location, assign });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders illustration, copy, and actions", () => {
    renderWithProviders(<ErrorPage />, { route: "/error", auth: false });

    expect(screen.getByTestId("error-state").querySelector("svg")).toBeInTheDocument();
    // The page says which error it is, as the 404 page does.
    expect(screen.getByText("Error 500")).toBeInTheDocument();
    expect(screen.queryByText(/505/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByText(/we’ve been told about it/i)).toHaveClass("font-rounded");

    expect(screen.getByRole("button", { name: /go back/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^overview$/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /homepage/i })).not.toBeInTheDocument();
  });

  it("shows the error's own message while developing", () => {
    renderWithProviders(<ErrorPage error={new Error("Rendered more hooks than during the previous render.")} />, { route: "/error", auth: false });
    expect(screen.getByText("Rendered more hooks than during the previous render.")).toBeInTheDocument();
  });

  it("goes back to the previous screen, or to the overview", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ErrorPage />, { route: "/error", auth: false });

    await user.click(screen.getByRole("button", { name: /go back/i }));
    expect(back).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /^overview$/i }));
    expect(assign).toHaveBeenCalledWith("/overview");
  });
});
