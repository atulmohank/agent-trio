import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PlanForm } from "@/components/landing/PlanForm";

afterEach(cleanup);

/** aria-describedby must name an element that exists, or be absent. */
function describedText(input: HTMLElement): string | null {
  const id = input.getAttribute("aria-describedby");
  if (id === null) return null;
  const target = document.getElementById(id);
  expect(target, `aria-describedby="${id}" points at nothing`).not.toBeNull();
  return target?.textContent ?? null;
}

function setup() {
  const onSubmit = vi.fn();
  const onSample = vi.fn();
  render(<PlanForm onSubmit={onSubmit} onSample={onSample} />);
  return { onSubmit, onSample, guests: screen.getByLabelText("Number of guests"), date: screen.getByLabelText("Date") };
}

describe("PlanForm", () => {
  it("links hints only where a hint exists (initial state)", () => {
    const { guests, date } = setup();
    expect(describedText(screen.getByLabelText("Event type"))).toBe("Pick one or type your own");
    expect(describedText(screen.getByLabelText("Budget"))).toBe("Total in rupees, including food and venue");
    expect(describedText(date)).toBeNull();
    expect(describedText(guests)).toBeNull();
    expect(guests.getAttribute("aria-invalid")).toBeNull();
  });

  it("marks an invalid field, links its error, focuses it, and clears both once corrected", async () => {
    const user = userEvent.setup();
    const { onSubmit, guests } = setup();
    await user.clear(guests);
    await user.click(screen.getByRole("button", { name: "Start planning" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(guests.getAttribute("aria-invalid")).toBe("true");
    expect(describedText(guests)).toContain("Enter a number");
    await waitFor(() => expect(document.activeElement).toBe(guests));

    await user.type(guests, "120");
    expect(guests.getAttribute("aria-invalid")).toBeNull();
    expect(describedText(guests)).toBeNull();
  });

  it("submits the parsed inputs", async () => {
    const user = userEvent.setup();
    const { onSubmit, guests } = setup();
    const budget = screen.getByLabelText("Budget");
    await user.clear(budget);
    await user.type(budget, "₹60,000");
    await user.clear(guests);
    await user.type(guests, "200");
    await user.click(screen.getByRole("button", { name: "Start planning" }));
    expect(onSubmit).toHaveBeenCalledWith({ eventType: "College fest", date: "2027-02-20", budget: 60_000, guests: 200 });
    expect(screen.getByText("₹300 per guest")).toBeTruthy();
  });

  it("starts the labelled broken sample without submitting the form", () => {
    const { onSubmit, onSample } = setup();
    fireEvent.click(screen.getByRole("button", { name: "Try a broken plan" }));
    expect(onSample).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
