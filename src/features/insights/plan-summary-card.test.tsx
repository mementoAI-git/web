import { expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PlanSummaryCard } from "./plan-summary-card";

const useSubscriptionSummary = vi.hoisted(() => vi.fn());
vi.mock("@/features/pricing/use-subscription-summary", () => ({
  useSubscriptionSummary,
}));

function setup(summary: object | null, canUseBilling = true) {
  useSubscriptionSummary.mockReturnValue({ summary });
  return render(<PlanSummaryCard canUseBilling={canUseBilling} />, { wrapper: MemoryRouter });
}

it("keeps the way into Billing when the plan isn't known", () => {
  setup(null);
  expect(screen.getByRole("heading", { name: "memento" })).toBeVisible();
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByRole("link", { name: "Usage and plan" })).toHaveAttribute("href", "/settings/billing");
});

it("renders nothing when neither the plan nor billing is available", () => {
  const { container } = setup(null, false);
  expect(container).toBeEmptyDOMElement();
});

it.each([
  [{ tier: "pro", status: "active" }, "memento pro", "Active"],
  [{ tier: "pro", status: "trialing" }, "memento pro", "Trial"],
  [{ tier: "pro", status: "past_due" }, "memento pro", "Past due"],
  [{ tier: "pro", status: "active", cancel_at_period_end: true }, "memento pro", "Cancels at period end"],
  [{ tier: "legacy", status: "active" }, "memento legacy", "Active"],
])("names the paid plan, shows its status and links to billing: %o", (summary, name, status) => {
  setup(summary);
  expect(screen.getByRole("heading", { name })).toBeVisible();
  expect(screen.getByRole("link", { name: "Manage plan" })).toHaveAttribute("href", "/settings/billing");
  expect(screen.getByRole("link", { name: `Usage and plan ${status}` })).toHaveAttribute("href", "/settings/billing");
});

it("offers free members an upgrade", () => {
  setup({ tier: "free", status: "active" });
  expect(screen.getByRole("heading", { name: "memento free" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Upgrade" })).toHaveAttribute("href", "/pricing");
  expect(screen.getByRole("link", { name: "Usage and plan" })).toHaveAttribute("href", "/settings/billing");
});

it("leaves out the billing links when billing is unavailable", () => {
  setup({ tier: "pro", status: "active" }, false);
  expect(screen.getByRole("heading", { name: "memento pro" })).toBeVisible();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
});
