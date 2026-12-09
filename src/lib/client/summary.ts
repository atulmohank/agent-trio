import { formatINR } from "@/lib/format";
import { assessBudget, hasPendingQuantity, totalText } from "@/lib/plan/budget-status";
import type { RunResult } from "@/lib/schemas/events";
import { SECTIONS, type Plan, type Section } from "@/lib/schemas/plan";

const SECTION_NAME: Record<Section, string> = { schedule: "schedule", budget: "budget", checklist: "checklist" };

/** Sections whose content differs between the first draft and the reviewed plan. */
function changedSections(first: Plan, final: Plan): Section[] {
  return SECTIONS.filter((s) => JSON.stringify(first[s]) !== JSON.stringify(final[s]));
}

function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

function countChange(label: string, before: number, after: number): string | null {
  if (before === after) return null;
  return `${label}: ${before} → ${after}`;
}

/** A numeric "A → B" only when both totals are known; otherwise each side in words, no arrow. */
function budgetChange(first: Plan, final: Plan): string | null {
  if (hasPendingQuantity(first) || hasPendingQuantity(final)) return `Budget: first draft ${totalText(first)}; reviewed plan ${totalText(final)}`;
  if (first.budgetTotal === final.budgetTotal) return null;
  return `Budget total: ${formatINR(first.budgetTotal)} → ${formatINR(final.budgetTotal)}`;
}

/** Concrete differences, e.g. "Budget total: ₹54,000 → ₹50,000". Only what the data shows. */
export function changeDetails(first: Plan, final: Plan): string[] {
  const lines = [
    countChange("Schedule slots", first.schedule.length, final.schedule.length),
    budgetChange(first, final),
    countChange("Budget lines", first.budget.length, final.budget.length),
    countChange("Checklist tasks", first.checklist.length, final.checklist.length),
  ];
  return lines.filter((line): line is string => line !== null);
}

/** The one-line headline under the plan title: what review actually changed. */
export function reviewHeadline(result: RunResult, budgetLimit: number): string {
  if (result.passedFirstReview) return "Passed on first review";
  const sections = changedSections(result.firstDraft, result.plan).map((s) => SECTION_NAME[s]);
  if (result.checks.some((c) => c.id === "ai-review" && c.status === "pending")) {
    if (sections.length === 0) return "Review not finished; the plan did not change";
    return `Review changed the ${joinWords(sections)}; the last review did not finish`;
  }
  const first = assessBudget(result.firstDraft, budgetLimit);
  const final = assessBudget(result.plan, budgetLimit);
  if (first.status === "over" && final.status === "within") return `${formatINR(first.over)} over in the first draft → within budget after review`;
  if (sections.length === 0) return "Review found issues; the plan did not change";
  return `Review changed the ${joinWords(sections)}`;
}

/** Plain-language status for the outcome badge. */
export const OUTCOME_LABEL: Record<RunResult["outcome"], string> = {
  checked: "Checked",
  needs_decision: "Needs organizer decision",
  unresolved: "Issues still open",
  incomplete: "Review not finished",
};
