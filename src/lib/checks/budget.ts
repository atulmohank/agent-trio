import { formatINR } from "@/lib/format";
import type { BudgetItem, Plan } from "@/lib/schemas/plan";
import { check, type CheckContext, type CheckResult } from "./types";

const AMOUNTS = { id: "valid-amounts", label: "Valid amounts", section: "budget", required: true } as const;
const LIMIT = { id: "within-budget", label: "Within budget", section: "budget", required: true } as const;
const BUFFER = { id: "contingency", label: "Contingency", section: "budget", required: false } as const;
const PRICES = { id: "price-stability", label: "Prices kept", section: "budget", required: false } as const;

function amountProblem(item: BudgetItem): string | null {
  if (item.quantity === 0) return `${item.name}: quantity is 0`;
  if (item.unitPrice > 0) return null;
  return item.free ? null : `${item.name}: ₹0 but not marked free or donated`;
}

/** Every line costs something, or is explicitly free/donated at ₹0. */
export function validAmounts(plan: Plan): CheckResult {
  const problems = plan.budget.map(amountProblem).filter((p): p is string => p !== null);
  if (problems.length > 0) return check(AMOUNTS, "failed", problems.join("; "));
  const free = plan.budget.filter((item) => item.unitPrice === 0).length;
  const freeNote = free > 0 ? `, ${free} free or donated` : "";
  return check(AMOUNTS, "passed", `${plan.budget.length} lines priced${freeNote}`);
}

/** Total must be ≤ the limit. Exact equality passes. */
export function withinBudget(plan: Plan, ctx: CheckContext): CheckResult {
  const missing = plan.budget.filter((item) => item.lineTotal === null).length;
  if (missing > 0) {
    return check(LIMIT, "failed", `Total unknown: ${missing} line(s) have no quantity`);
  }
  const total = plan.budgetTotal;
  const planned = `${formatINR(total)} planned · ${formatINR(ctx.budgetLimit)} limit`;
  if (total > ctx.budgetLimit) {
    return check(LIMIT, "failed", `${planned} · ${formatINR(total - ctx.budgetLimit)} over`);
  }
  return check(LIMIT, "passed", `${planned} · ${formatINR(ctx.budgetLimit - total)} left`);
}

/** Advisory: a contingency line protects the plan from small surprises. */
export function contingency(plan: Plan, ctx: CheckContext): CheckResult {
  const amount = plan.budget
    .filter((item) => item.category === "contingency")
    .reduce((sum, item) => sum + (item.lineTotal ?? 0), 0);
  if (amount === 0) return check(BUFFER, "warning", "No contingency set aside");
  const share = Math.round((amount / ctx.budgetLimit) * 100);
  return check(BUFFER, "passed", `${formatINR(amount)} contingency (${share}% of budget)`);
}

/** Advisory: a repair keeps earlier unit prices unless its notes explain the change. */
export function priceStability(previous: Plan | null, next: Plan, notes: string[]): CheckResult {
  if (!previous) return check(PRICES, "passed", "First draft");
  const before = new Map(previous.budget.map((item) => [item.name.toLowerCase(), item.unitPrice]));
  const text = notes.join(" ").toLowerCase();
  const unexplained = next.budget.filter((item) => {
    const old = before.get(item.name.toLowerCase());
    return old !== undefined && old !== item.unitPrice && !text.includes(item.name.toLowerCase());
  });
  if (unexplained.length === 0) return check(PRICES, "passed", "Unit prices unchanged or explained");
  const list = unexplained.map((item) => item.name).join(", ");
  return check(PRICES, "warning", `Price changed without a reason: ${list}`);
}
