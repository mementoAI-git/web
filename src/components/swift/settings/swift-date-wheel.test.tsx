import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DateWheel } from "./swift-date-wheel";

describe("DateWheel", () => {
  it("shows the date on the three wheels", () => {
    render(<DateWheel value="1990-03-11" onChange={() => undefined} />);
    expect(screen.getByRole("listbox", { name: "Day" }).querySelector("[aria-selected=true]")?.textContent).toBe("11");
    expect(screen.getByRole("listbox", { name: "Month" }).querySelector("[aria-selected=true]")?.textContent).toBe("March");
    expect(screen.getByRole("listbox", { name: "Year" }).querySelector("[aria-selected=true]")?.textContent).toBe("1990");
  });

  it("keeps the day inside a shorter month", () => {
    const onChange = vi.fn();
    render(<DateWheel value="1990-01-31" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("listbox", { name: "Month" }), { key: "ArrowDown" });
    expect(onChange).toHaveBeenCalledWith("1990-02-28");
  });

  it("steps the year with the arrow keys", () => {
    const onChange = vi.fn();
    render(<DateWheel value="1990-06-15" onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole("listbox", { name: "Year" }), { key: "ArrowDown" });
    expect(onChange).toHaveBeenCalledWith("1989-06-15");
  });
});
