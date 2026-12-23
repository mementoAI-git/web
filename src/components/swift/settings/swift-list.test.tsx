import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ListTextRow } from "./swift-list";

describe("ListTextRow", () => {
  it("saves on Enter", async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    render(<ListTextRow label="City" value="" placeholder="Add your city" onSave={onSave} />);
    const input = screen.getByLabelText("City");
    fireEvent.change(input, { target: { value: "Lagos" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
    await waitFor(() => expect(onSave).toHaveBeenCalledWith("Lagos"));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("puts the saved value back on Escape", () => {
    const onSave = vi.fn().mockResolvedValue(true);
    render(<ListTextRow label="City" value="Accra" placeholder="Add your city" onSave={onSave} />);
    const input = screen.getByLabelText("City") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Lagos" } });
    fireEvent.keyDown(input, { key: "Escape" });
    fireEvent.blur(input);
    expect(input.value).toBe("Accra");
    expect(onSave).not.toHaveBeenCalled();
  });
});
