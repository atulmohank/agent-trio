import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BudgetCard } from "@/components/result/BudgetCard";
import { BudgetTable } from "@/components/run/BudgetTable";
import { withinBudget } from "@/lib/checks/budget";
import { reviewHeadline } from "@/lib/client/summary";
import { assemblePlan } from "@/lib/plan/assemble";
import { assessBudget } from "@/lib/plan/budget-status";
import type { RunResult } from "@/lib/schemas/events";
import { BUDGET_V2, DRAFT_V1, line } from "./support/college-fest";

afterEach(cleanup);

const ctx = { guests: 150, budgetLimit: 50_000, needsFood: true, needsSeating: false };
/** ₹46,500 known, but the chairs line has no quantity, so the real total is unknown. */
const PENDING = assemblePlan({ ...DRAFT_V1, budget: [...BUDGET_V2.slice(0, 5), line("Chairs", "seating", null, 30)] }, 2, "2027-01-01");
const COMPLETE = assemblePlan({ ...DRAFT_V1, budget: BUDGET_V2 }, 2, "2027-01-01");

describe("budget with a missing quantity", () => {
  it("is pending everywhere: the check, the card, the feed table and the headline", () => {
    expect(assessBudget(PENDING, 50_000)).toEqual({ status: "pending", knownSubtotal: 46_500, missingLines: 1, limit: 50_000 });
    expect(withinBudget(PENDING, ctx)).toMatchObject({ status: "failed", evidence: "Total unknown: 1 line(s) have no quantity" });

    render(<BudgetCard plan={PENDING} limit={50_000} />);
    expect(screen.getByText(/Known subtotal ₹46,500 of ₹50,000/)).toBeTruthy();
    expect(screen.getByText("Total pending quantity")).toBeTruthy();
    expect(screen.queryByText(/Within budget/)).toBeNull();
    cleanup();

    render(<BudgetTable plan={PENDING} limit={50_000} />);
    expect(screen.getByRole("rowheader", { name: "Known subtotal" })).toBeTruthy();
    expect(screen.getByText("Total pending quantity")).toBeTruthy();
    expect(screen.queryByText(/left$/)).toBeNull();

    const result = { passedFirstReview: false, firstDraft: assemblePlan(DRAFT_V1, 1, "2027-01-01"), plan: PENDING } as RunResult;
    expect(reviewHeadline(result, 50_000)).not.toMatch(/within budget/);
  });

  it("shows Within budget only when every line has a quantity", () => {
    render(<BudgetCard plan={COMPLETE} limit={50_000} />);
    expect(screen.getByText(/Within budget · ₹0 left/)).toBeTruthy();
    cleanup();
    render(<BudgetTable plan={assemblePlan(DRAFT_V1, 1, "2027-01-01")} limit={50_000} />);
    expect(screen.getByText("₹4,000 over")).toBeTruthy();
  });
});
