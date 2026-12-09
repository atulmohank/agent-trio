import type { BudgetItem, Plan } from "@/lib/schemas/plan";
import { check, type CheckContext, type CheckResult } from "./types";

const PRESENT = { id: "quantities-present", label: "Quantities given", section: "budget", required: true } as const;
const FOOD = { id: "food-covers-guests", label: "Food for every guest", section: "budget", required: true } as const;
const SEATS = { id: "seating-covers-guests", label: "Seats for every guest", section: "budget", required: true } as const;

/** Every budget line needs a quantity so the budget and checklist agree. */
export function quantitiesPresent(plan: Plan): CheckResult {
  const missing = plan.budget.filter((item) => item.quantity === null).map((item) => item.name);
  if (missing.length > 0) return check(PRESENT, "failed", `Missing quantity: ${missing.join(", ")}`);
  return check(PRESENT, "passed", `${plan.budget.length} lines with quantities`);
}

function linesOf(plan: Plan, category: BudgetItem["category"]): BudgetItem[] {
  return plan.budget.filter((item) => item.category === category);
}

/** The main meal must cover every guest. Several food lines (tea, snacks) don't add up. */
export function foodCoversGuests(plan: Plan, ctx: CheckContext): CheckResult {
  if (!ctx.needsFood) return check(FOOD, "passed", "Food not required for this event");
  const lines = linesOf(plan, "food");
  if (lines.length === 0) return check(FOOD, "failed", `No food line for ${ctx.guests} guests`);
  const best = lines.reduce((a, b) => ((b.quantity ?? 0) > (a.quantity ?? 0) ? b : a));
  const qty = best.quantity ?? 0;
  const evidence = `${qty} ${best.unit} for ${ctx.guests} guests`;
  if (qty < ctx.guests) return check(FOOD, "failed", `${evidence} · ${ctx.guests - qty} short`);
  return check(FOOD, "passed", evidence);
}

/** Seats add up across lines (chairs + benches). */
export function seatingCoversGuests(plan: Plan, ctx: CheckContext): CheckResult {
  if (!ctx.needsSeating) return check(SEATS, "passed", "Seating not required for this event");
  const lines = linesOf(plan, "seating");
  if (lines.length === 0) return check(SEATS, "failed", `No seating line for ${ctx.guests} guests`);
  const seats = lines.reduce((sum, item) => sum + (item.quantity ?? 0), 0);
  const evidence = `${seats} seats for ${ctx.guests} guests`;
  if (seats < ctx.guests) return check(SEATS, "failed", `${evidence} · ${ctx.guests - seats} short`);
  return check(SEATS, "passed", evidence);
}
