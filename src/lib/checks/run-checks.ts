import type { AiReview } from "@/lib/schemas/agents";
import { SECTIONS, type Plan, type Section } from "@/lib/schemas/plan";
import { contingency, priceStability, validAmounts, withinBudget } from "./budget";
import { sectionsComplete } from "./completeness";
import { foodCoversGuests, quantitiesPresent, seatingCoversGuests } from "./quantities";
import { noOverlaps, positiveDurations } from "./schedule";
import { venuePresent } from "./venue";
import { check, type CheckContext, type CheckResult } from "./types";

export type CodeCheckOptions = { previous: Plan | null; changeNotes: string[] };

/** Every deterministic check, recomputed from scratch on the assembled draft. */
export function runCodeChecks(plan: Plan, ctx: CheckContext, opts: CodeCheckOptions): CheckResult[] {
  return [
    sectionsComplete(plan),
    quantitiesPresent(plan),
    venuePresent(plan),
    validAmounts(plan),
    withinBudget(plan, ctx),
    positiveDurations(plan),
    noOverlaps(plan),
    foodCoversGuests(plan, ctx),
    seatingCoversGuests(plan, ctx),
    contingency(plan, ctx),
    priceStability(opts.previous, plan, opts.changeNotes),
  ];
}

const AI_CHECK = { id: "ai-review", label: "Devil's Advocate review", section: "review", required: true } as const;

/** The AI review as a check row. Pending until Devil's Advocate has actually answered. */
export function aiReviewCheck(review: AiReview | null): CheckResult {
  if (!review) return check(AI_CHECK, "pending", "Review not finished");
  const blocking = review.issues.filter((issue) => issue.blocking);
  if (blocking.length > 0) return check(AI_CHECK, "failed", `${blocking.length} issue(s) to fix`);
  if (review.issues.length > 0) return check(AI_CHECK, "warning", `${review.issues.length} suggestion(s)`);
  return check(AI_CHECK, "passed", "No issues found");
}

export function failingRequired(checks: CheckResult[]): CheckResult[] {
  return checks.filter((c) => c.required && c.status !== "passed");
}

/**
 * Final verdict. A plan passes only if every required check passed.
 * The AI's "pass" is just one more required check, so it can never override a failed code check.
 */
export function combineVerdict(codeChecks: CheckResult[], review: AiReview | null): {
  verdict: "pass" | "fail";
  checks: CheckResult[];
} {
  const checks = [...codeChecks, aiReviewCheck(review)];
  return { verdict: failingRequired(checks).length === 0 ? "pass" : "fail", checks };
}

/** Sections that must go back to Workhorse: from failed code checks and blocking AI issues. */
export function sectionsToFix(checks: CheckResult[], review: AiReview | null, plan: Plan): Section[] {
  const out = new Set<Section>();
  for (const c of checks) {
    const skip = !c.required || c.status !== "failed" || c.section === "review" || c.id === "sections-complete";
    if (!skip) out.add(c.section as Section);
  }
  for (const issue of review?.issues ?? []) if (issue.blocking) out.add(issue.section);
  for (const section of SECTIONS) if (plan[section].length === 0) out.add(section);
  return [...out];
}
