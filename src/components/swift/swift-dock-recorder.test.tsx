import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SwiftDockRecorder, type DockRecording } from "./swift-dock-recorder";

const take = (overrides: Partial<DockRecording> = {}): DockRecording => ({
  phase: "recording",
  seconds: 65,
  levels: [4, 12, 20],
  onCancel: vi.fn(),
  onDone: vi.fn(),
  onTogglePause: vi.fn(),
  ...overrides,
});

describe("SwiftDockRecorder", () => {
  it("shows the time and wires cancel, pause and Done", async () => {
    const props = take();
    render(<SwiftDockRecorder {...props} />);
    expect(screen.getByLabelText("Recording, 1:05")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Pause recording" }));
    await userEvent.click(screen.getByRole("button", { name: /done/i }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel recording" }));
    expect(props.onTogglePause).toHaveBeenCalledOnce();
    expect(props.onDone).toHaveBeenCalledOnce();
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("offers resume while paused", () => {
    render(<SwiftDockRecorder {...take({ phase: "paused" })} />);
    expect(screen.getByLabelText("Paused at 1:05")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume recording" })).toHaveAttribute("aria-pressed", "true");
  });

  it("holds Done and pause while the microphone starts or the take saves, but can still cancel", () => {
    const { rerender } = render(<SwiftDockRecorder {...take({ phase: "starting" })} />);
    expect(screen.getByRole("button", { name: /done/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pause recording" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel recording" })).toBeEnabled();
    rerender(<SwiftDockRecorder {...take({ phase: "saving" })} />);
    expect(screen.getByText("Saving…")).toBeInTheDocument();
  });

  it("says when it hears nothing", () => {
    render(<SwiftDockRecorder {...take({ silent: true })} />);
    expect(screen.getByText(/No sound yet/)).toBeInTheDocument();
  });
});
