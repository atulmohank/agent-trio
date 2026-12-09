import { assignWork, draftPlan, revisePlan } from "@/lib/agents/agents";
import { sectionsToFix } from "@/lib/checks/run-checks";
import { BROKEN_PLAN_DRAFT, BROKEN_PLAN_NEEDS } from "@/lib/fixtures/broken-plan";
import { assemblePlan, mergeRevision, toModelPlan } from "@/lib/plan/assemble";
import type { Plan } from "@/lib/schemas/plan";
import { countedCall } from "./calls";
import { buildResult, describeFailure } from "./outcome";
import { reviewRound } from "./review";
import { initState, MAX_ROUNDS, type RunOptions, type RunState } from "./types";

function setFirstDraft(state: RunState, plan: Plan): void {
  Object.assign(state, { current: plan, firstDraft: plan });
}

/** Mastermind assigns, then Workhorse returns one structured plan covering all three sections. */
async function firstDraft(opts: RunOptions, state: RunState): Promise<void> {
  if (opts.sample === "broken-plan") {
    state.needs = BROKEN_PLAN_NEEDS;
    setFirstDraft(state, assemblePlan(BROKEN_PLAN_DRAFT, 1, opts.today));
    opts.emit({ type: "draft_submitted", round: 1, kind: "sample", plan: state.current as Plan, changes: [] });
    return;
  }
  opts.emit({ type: "agent_started", agent: "mastermind", round: 1, task: "Assigning schedule, budget and checklist" });
  const assignment = await countedCall(opts, state, "mastermind", (s) => assignWork(opts.model, opts.input, s));
  state.needs = { needsFood: assignment.requirements.needsFood, needsSeating: assignment.requirements.needsSeating };
  opts.emit({ type: "assigned", assignment });
  opts.emit({ type: "agent_started", agent: "workhorse", round: 1, task: "Building the schedule, budget and checklist" });
  const draft = await countedCall(opts, state, "workhorse", (s) => draftPlan(opts.model, opts.input, assignment, s));
  setFirstDraft(state, assemblePlan(draft, 1, opts.today));
  opts.emit({ type: "draft_submitted", round: 1, kind: "first", plan: state.current as Plan, changes: [] });
}

/** Send failing sections back; Workhorse revises only those; the merged draft replaces the current one. */
async function repair(opts: RunOptions, state: RunState, round: number): Promise<boolean> {
  const plan = state.current as Plan;
  const sections = sectionsToFix(state.checks, state.lastReview, plan);
  if (sections.length === 0) return false;
  const issues = state.openIssues.filter((issue) => sections.includes(issue.section));
  opts.emit({ type: "sent_back", round, sections, issues });
  opts.emit({ type: "agent_started", agent: "workhorse", round: round + 1, task: `Revising ${sections.join(", ")}` });
  const args = { plan: toModelPlan(plan), sections, issues };
  const revision = await countedCall(opts, state, "workhorse", (s) => revisePlan(opts.model, opts.input, args, s));
  const merged = mergeRevision(plan, revision, sections, opts.today);
  const changes = revision.changes.filter((change) => sections.includes(change.section));
  Object.assign(state, { previous: plan, current: merged, changeNotes: changes.map((c) => c.note) });
  opts.emit({ type: "draft_submitted", round: round + 1, kind: "revision", plan: merged, changes });
  return true;
}

async function reviewLoop(opts: RunOptions, state: RunState): Promise<void> {
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const verdict = await reviewRound(opts, state, state.current as Plan, round);
    if (verdict === "pass") {
      state.passed = true;
      return;
    }
    if (round === MAX_ROUNDS) return;
    if (!(await repair(opts, state, round))) return;
  }
}

/**
 * Runs the whole agent loop and emits exactly one terminal event.
 * If the run stops early, the latest complete draft is returned with unfinished checks Pending.
 * If there is no complete draft yet, the run fails with a clear reason — never an invented plan.
 */
export async function runWorkflow(opts: RunOptions): Promise<void> {
  const state = initState();
  opts.emit({ type: "run_started", input: opts.input, maxRounds: MAX_ROUNDS, sample: opts.sample ?? null });
  try {
    await firstDraft(opts, state);
    await reviewLoop(opts, state);
    opts.emit({ type: "complete", result: buildResult(state, opts.input, null) });
  } catch (error) {
    const reason = describeFailure(error);
    if (state.current) opts.emit({ type: "complete", result: buildResult(state, opts.input, reason) });
    else opts.emit({ type: "failed", reason, retryable: true });
  }
}
