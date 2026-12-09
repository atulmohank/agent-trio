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
const AI_SUGGESTIONS = { id: "ai-suggestions", label: "Devil's Advocate suggestions", section: "review", required: false } as const;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * The AI review as one required check row. Pending until Devil's Advocate has answered.
 * Its verdict and its issue list must agree before it can pass:
 * - any blocking issue fails it, even when the verdict says "pass" (the contradiction is named);
 * - an explicit "fail" fails it, even with no blocking issue to send back;
 * - a "pass" with only advisory suggestions passes, and counts them in the evidence.
 */
export function aiReviewCheck(review: AiReview | null): CheckResult {
  if (!review) return check(AI_CHECK, "pending", "Review not finished");
  const blocking = review.issues.filter((issue) => issue.blocking).length;
  const advisory = review.issues.length - blocking;
  if (blocking > 0 && review.verdict === "pass") {
    return check(AI_CHECK, "failed", `Said pass but listed ${plural(blocking, "blocking issue")} · treated as a fail`);
  }
  if (blocking > 0) return check(AI_CHECK, "failed", `${plural(blocking, "issue")} to fix`);
  if (review.verdict === "fail") {
    const extra = advisory > 0 ? ` · ${plural(advisory, "suggestion")}` : "";
    return check(AI_CHECK, "failed", `Failed the plan without naming a blocking issue${extra}`);
  }
  if (advisory > 0) return check(AI_CHECK, "passed", `No blocking issues · ${plural(advisory, "suggestion")}`);
  return check(AI_CHECK, "passed", "No issues found");
}

/** Advisory row that keeps non-blocking AI suggestions visible to the organizer. Never blocks Checked. */
function aiSuggestionsCheck(review: AiReview | null): CheckResult[] {
  const advisory = review?.issues.filter((issue) => !issue.blocking) ?? [];
  if (advisory.length === 0) return [];
  return [check(AI_SUGGESTIONS, "warning", advisory.map((i) => `${i.problem}. Fix: ${i.fix}`).join(" · "))];
}

/** Required checks that are not Passed (Failed, Warning or Pending all block Checked). */
function failingRequired(checks: CheckResult[]): CheckResult[] {
  return checks.filter((c) => c.required && c.status !== "passed");
}

/**
 * Final verdict. A plan passes only if every required check passed.
 * The AI review is one more required check, so an AI "pass" can never override a failed code check,
 * and an AI "fail" can never be ignored. Advisory suggestions are added as a non-required row.
 */
export function combineVerdict(codeChecks: CheckResult[], review: AiReview | null): {
  verdict: "pass" | "fail";
  checks: CheckResult[];
} {
  const checks = [...codeChecks, aiReviewCheck(review), ...aiSuggestionsCheck(review)];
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
