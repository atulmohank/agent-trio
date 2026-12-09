import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GuestStepper } from "@/components/landing/GuestStepper";
import { EventInputSchema, MAX_GUESTS } from "@/lib/schemas/input";

afterEach(cleanup);

describe("GuestStepper", () => {
  it("clamps + at the same cap the input schema enforces", () => {
    const onChange = vi.fn();
    render(<GuestStepper value={String(MAX_GUESTS - 3)} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "10 more guests" }));
    expect(onChange).toHaveBeenCalledWith(String(MAX_GUESTS));
    const base = { eventType: "Workshop", date: "2027-02-20", budget: 50_000 };
    expect(EventInputSchema.safeParse({ ...base, guests: MAX_GUESTS }).success).toBe(true);
    expect(EventInputSchema.safeParse({ ...base, guests: MAX_GUESTS + 1 }).success).toBe(false);
  });

  it("never steps below one guest", () => {
    const onChange = vi.fn();
    render(<GuestStepper value="4" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "10 fewer guests" }));
    expect(onChange).toHaveBeenCalledWith("1");
  });
});
