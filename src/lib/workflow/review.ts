import { reviewWithAi } from "@/lib/agents/agents";
import { toModelPlan } from "@/lib/plan/assemble";
import { aiReviewCheck, combineVerdict, runCodeChecks } from "@/lib/checks/run-checks";
import type { CheckContext, CheckResult } from "@/lib/checks/types";
import type { AiReview } from "@/lib/schemas/agents";
import type { Issue } from "@/lib/schemas/events";
import type { Plan, Section } from "@/lib/schemas/plan";
import { countedCall } from "./calls";
import type { RunOptions, RunState } from "./types";

const FIX_HINT: Record<string, string> = {
  "sections-complete": "Fill every empty section",
  "quantities-present": "Give every budget line a whole-number quantity",
  "venue-present": "Add a venue line (category venue); mark it free if the space costs nothing",
  "valid-amounts": "Price every line above ₹0, or mark it free or donated",
  "within-budget": "Bring the total down to the budget limit or below",
  "positive-durations": "Make every activity end after it starts",
  "no-overlaps": "Move activities so none run at the same time",
  "food-covers-guests": "Order enough of the main meal for every guest",
  "seating-covers-guests": "Arrange enough seats for every guest",
};

function codeIssues(checks: CheckResult[]): Issue[] {
  return checks
    .filter((c) => c.required && c.status === "failed" && c.section !== "review")
    .map((c) => ({
      id: `code:${c.id}`,
      section: c.section as Section,
      source: "code" as const,
      problem: `${c.label}: ${c.evidence}`,
      fix: FIX_HINT[c.id] ?? "Fix this check",
    }));
}

function aiIssues(review: AiReview, round: number): Issue[] {
  return review.issues
    .filter((issue) => issue.blocking)
    .map((issue, n) => ({ id: `ai:${round}:${n + 1}`, source: "ai" as const, ...issue }));
}

/** Only Devil's Advocate marks a repair Fixed: code issues by recheck, AI issues by its own word. */
export function fixedIssues(previous: Issue[], now: Issue[], review: AiReview): Issue[] {
  const stillOpen = new Set(now.map((issue) => issue.id));
  const resolved = new Set(review.resolvedIssueIds);
  return previous.filter((issue) => (issue.source === "code" ? !stillOpen.has(issue.id) : resolved.has(issue.id)));
}

export function checkContext(opts: RunOptions, state: RunState): CheckContext {
  return { guests: opts.input.guests, budgetLimit: opts.input.budget, ...state.needs };
}

/**
 * One review round: rerun every required code check on the assembled draft, then ask the AI.
 * Until the AI answers, its row stays Pending, so a timeout leaves an honest record.
 */
export async function reviewRound(opts: RunOptions, state: RunState, plan: Plan, round: number): Promise<"pass" | "fail"> {
  const code = runCodeChecks(plan, checkContext(opts, state), { previous: state.previous, changeNotes: state.changeNotes });
  state.checks = [...code, aiReviewCheck(null)];
  if (round === 1) state.firstChecks = state.checks;
  opts.emit({ type: "agent_started", agent: "devils-advocate", round, task: "Rechecking every number and looking for risks" });
  const args = { plan: toModelPlan(plan), checks: code, open: state.openIssues };
  const review = await countedCall(opts, state, "devils-advocate", (signal) => reviewWithAi(opts.model, opts.input, args, signal));
  const { verdict, checks } = combineVerdict(code, review);
  const issues = [...codeIssues(checks), ...aiIssues(review, round)];
  const fixed = round > 1 ? fixedIssues(state.openIssues, issues, review) : [];
  if (fixed.length > 0) opts.emit({ type: "fixed", round, issues: fixed });
  Object.assign(state, { checks, lastReview: review, openIssues: issues, round });
  if (round === 1) Object.assign(state, { firstChecks: checks, passedFirstReview: verdict === "pass" });
  opts.emit({ type: "review_finished", round, verdict, checks, issues });
  return verdict;
}
