import { describe, expect, it } from "vitest";
import { asSentence } from "@/lib/client/announce";
import { INITIAL_RUN, runReducer, type RunAction, type RunState } from "@/lib/client/run-state";
import { changeDetails, reviewHeadline } from "@/lib/client/summary";
import { assemblePlan } from "@/lib/plan/assemble";
import type { RunResult, WorkflowEvent } from "@/lib/schemas/events";
import { BUDGET_V2, COLLEGE_FEST, DRAFT_V1 } from "./support/college-fest";

const v1 = assemblePlan(DRAFT_V1, 1, "2027-01-01");
const v2 = assemblePlan({ ...DRAFT_V1, budget: BUDGET_V2 }, 2, "2027-01-01");

function result(over: Partial<RunResult> = {}): RunResult {
  return {
    outcome: "checked", rounds: 2, agentCalls: 5, plan: v2, checks: [], openIssues: [],
    firstDraft: v1, firstDraftChecks: [], passedFirstReview: false, decision: null, note: null, ...over,
  };
}

const reduce = (events: WorkflowEvent[], start: RunState = INITIAL_RUN) =>
  events.reduce((s, event, i) => runReducer(s, { type: "event", event, at: i } satisfies RunAction), start);

const draft = (kind: "first" | "revision", plan = v1): WorkflowEvent => ({ type: "draft_submitted", round: kind === "first" ? 1 : 2, kind, plan, changes: [] });

describe("run reducer", () => {
  it("collapses the earlier breakdown once a revision arrives", () => {
    const state = reduce([draft("first"), draft("revision", v2)]);
    expect(state.feed.map((item) => item.kind === "draft" && item.collapsed)).toEqual([true, false]);
  });

  it("tracks the round and the working agent", () => {
    const state = reduce([
      { type: "run_started", input: COLLEGE_FEST, maxRounds: 3, sample: null },
      { type: "agent_started", agent: "devils-advocate", round: 2, task: "Rechecking" },
    ]);
    expect(state).toMatchObject({ round: 2, maxRounds: 3, active: { agent: "devils-advocate" } });
  });

  it("shows model fallback and retry events in the feed", () => {
    const state = reduce([
      { type: "model_fallback", agent: "mastermind", from: "a", to: "b" },
      { type: "retry_wait", agent: "workhorse", attempt: 1, waitMs: 2000 },
    ]);
    expect(state.feed.map((item) => item.kind)).toEqual(["fallback", "retry"]);
  });

  it("ignores anything after the terminal event", () => {
    const done = reduce([{ type: "complete", result: result() }]);
    expect(runReducer(done, { type: "interrupted" })).toBe(done);
  });
});

describe("review headline", () => {
  it("names the overspend only when the first draft was really over", () => {
    expect(reviewHeadline(result(), 50_000)).toBe("₹4,000 over in the first draft → within budget after review");
  });

  it("says Passed on first review when nothing failed", () => {
    expect(reviewHeadline(result({ passedFirstReview: true, firstDraft: v2 }), 50_000)).toBe("Passed on first review");
  });

  it("names the changed section when the budget was never over", () => {
    const longer = assemblePlan({ ...DRAFT_V1, budget: BUDGET_V2, schedule: DRAFT_V1.schedule.slice(1) }, 1, "2027-01-01");
    expect(reviewHeadline(result({ firstDraft: longer }), 50_000)).toBe("Review changed the schedule");
  });

  it("lists concrete differences", () => {
    expect(changeDetails(v1, v2)).toContain("Budget total: ₹54,000 → ₹50,000");
  });
});

describe("error text", () => {
  it("adds the missing full stop before the Retry sentence", () => {
    expect(asSentence("Planning is unavailable: the server has no Gemini API key configured")).toBe(
      "Planning is unavailable: the server has no Gemini API key configured.",
    );
  });

  it("leaves a finished sentence alone", () => {
    expect(asSentence("Gemini is busy right now. Try again in a minute.")).toBe("Gemini is busy right now. Try again in a minute.");
  });
});
