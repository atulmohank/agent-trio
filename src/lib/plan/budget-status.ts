import { formatINR } from "@/lib/format";
import type { Plan } from "@/lib/schemas/plan";

/**
 * Where the plan stands against the budget limit. Shared by the Within budget check, the budget card,
 * the feed's budget table and the review headline, so they can never disagree.
 * "pending": at least one line has no quantity, so only a known subtotal exists and the plan is
 * neither within nor over budget yet.
 */
export type BudgetAssessment =
  | { status: "pending"; knownSubtotal: number; missingLines: number; limit: number }
  | { status: "within"; total: number; left: number; limit: number }
  | { status: "over"; total: number; over: number; limit: number };

/** Lines with no quantity have no line total, so the plan total is only a known subtotal. */
export function hasPendingQuantity(plan: Plan): boolean {
  return plan.budget.some((item) => item.lineTotal === null);
}

/** Pure: reads only line totals (computed in code) and the limit. Exact equality counts as within. */
export function assessBudget(plan: Plan, limit: number): BudgetAssessment {
  const missingLines = plan.budget.filter((item) => item.lineTotal === null).length;
  const total = plan.budgetTotal;
  if (missingLines > 0) return { status: "pending", knownSubtotal: total, missingLines, limit };
  if (total > limit) return { status: "over", total, over: total - limit, limit };
  return { status: "within", total, left: limit - total, limit };
}

export const PENDING_TOTAL = "Total pending quantity";
export const KNOWN_SUBTOTAL = "Known subtotal";

/** "₹54,000 total", or "Known subtotal ₹46,500" while a quantity is missing. Used by the feed, announcements and summary. */
export function totalText(plan: Plan): string {
  return hasPendingQuantity(plan) ? `${KNOWN_SUBTOTAL} ${formatINR(plan.budgetTotal)}` : `${formatINR(plan.budgetTotal)} total`;
}
