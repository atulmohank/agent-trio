import { AgentError } from "@/lib/agents/model";
import { formatINR } from "@/lib/format";
import type { Decision, Outcome, RunResult } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import type { Plan } from "@/lib/schemas/plan";
import type { RunState } from "./types";

const ESSENTIAL = new Set(["food", "seating", "venue"]);

/** When the budget still doesn't fit, give the organiser the shortfall and a concrete choice. */
function decisionFor(plan: Plan, limit: number): Decision | null {
  const shortfall = plan.budgetTotal - limit;
  if (shortfall <= 0 || plan.budget.some((item) => item.lineTotal === null)) return null;
  const cuttable = plan.budget
    .filter((item) => !ESSENTIAL.has(item.category) && (item.lineTotal ?? 0) >= shortfall)
    .toSorted((a, b) => (b.lineTotal ?? 0) - (a.lineTotal ?? 0))[0];
  const raise = `Raise the budget by ${formatINR(shortfall)} to ${formatINR(plan.budgetTotal)}`;
  const cut = cuttable
    ? `cut ${formatINR(shortfall)} from ${cuttable.name} (now ${formatINR(cuttable.lineTotal ?? 0)})`
    : `reduce the guest count or drop an activity to save ${formatINR(shortfall)}`;
  return { shortfall, choice: `${raise}, or ${cut}.` };
}

function outcomeOf(state: RunState, plan: Plan, limit: number, stopped: string | null): Outcome {
  if (stopped) return "incomplete";
  if (state.passed) return "checked";
  return decisionFor(plan, limit) ? "needs_decision" : "unresolved";
}

/** Why a finished run is not Checked when nothing else on screen says so. */
function unexplainedFail(state: RunState): string | null {
  const review = state.lastReview;
  if (state.passed || !review || review.verdict !== "fail" || state.openIssues.length > 0) return null;
  return "Devil's Advocate failed the plan without naming a problem to fix, so it is not marked Checked. Read the checks before using it.";
}

/**
 * Builds the run's final result from its state.
 * Precondition: a complete draft exists (`state.current` is set); callers emit "failed" instead when it is not.
 * `stopped` is why the run ended early (deadline, call limit, model error); it makes the outcome "incomplete".
 */
export function buildResult(state: RunState, input: EventInput, stopped: string | null): RunResult {
  const plan = state.current;
  if (!plan) throw new Error("buildResult needs a complete draft");
  return {
    outcome: outcomeOf(state, plan, input.budget, stopped),
    rounds: state.round,
    agentCalls: state.calls,
    plan,
    checks: state.checks,
    openIssues: state.openIssues,
    firstDraft: state.firstDraft ?? plan,
    firstDraftChecks: state.firstChecks,
    passedFirstReview: state.passedFirstReview,
    decision: state.passed ? null : decisionFor(plan, input.budget),
    note: stopped ?? unexplainedFail(state),
  };
}

/** Plain-language reason for the feed. Never includes keys, stack traces or raw model output. */
export function describeFailure(error: unknown): string {
  if (error instanceof AgentError) return error.message;
  if (error instanceof DOMException && error.name === "TimeoutError") return "The run reached its time limit";
  return "Something went wrong while planning. Try again.";
}
