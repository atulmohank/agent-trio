import { describe, expect, it } from "vitest";
import { combineVerdict, runCodeChecks } from "@/lib/checks/run-checks";
import type { CheckResult } from "@/lib/checks/types";
import { assemblePlan } from "@/lib/plan/assemble";
import type { AiReview } from "@/lib/schemas/agents";
import { AI_PASS, ASSIGNMENT, BUDGET_V2, COLLEGE_FEST, DRAFT_V1, REVISION_V2 } from "./support/college-fest";
import { resultOf, runAndCollect } from "./support/run";
import { scriptedModel, type Step } from "./support/scripted-model";

const ctx = { guests: 150, budgetLimit: 50_000, needsFood: true, needsSeating: false };
const opts = { previous: null, changeNotes: [] };
const GOOD = { ...DRAFT_V1, budget: BUDGET_V2 };
const goodChecks = () => runCodeChecks(assemblePlan(GOOD, 1, "2027-01-01"), ctx, opts);
const overBudgetChecks = () => runCodeChecks(assemblePlan(DRAFT_V1, 1, "2027-01-01"), ctx, opts);

const issue = (blocking: boolean) => ({ section: "schedule" as const, problem: "No setup slot before the opening", fix: "Add 30 minutes of setup", blocking });
const FAIL_NO_ISSUES: AiReview = { verdict: "fail", issues: [], resolvedIssueIds: [] };
const PASS_ADVISORY: AiReview = { verdict: "pass", issues: [issue(false)], resolvedIssueIds: [] };
const PASS_BLOCKING: AiReview = { verdict: "pass", issues: [issue(true)], resolvedIssueIds: [] };

/** The repair really adds a setup slot, ending exactly when registration starts (no overlap). */
const WITH_SETUP = [{ activity: "Setup and sound check", start: "08:00", end: "09:00" }, ...DRAFT_V1.schedule];
const aiRow = (checks: CheckResult[]) => checks.find((c) => c.id === "ai-review");

function run(review: AiReview, draft = GOOD, more: Step[] = []) {
  const { model } = scriptedModel([
    { agent: "mastermind", respond: ASSIGNMENT },
    { agent: "workhorse", respond: draft },
    { agent: "devils-advocate", respond: review },
    ...more,
  ]);
  return runAndCollect({ input: COLLEGE_FEST, model });
}

describe("verdict matrix", () => {
  it("an explicit fail with no issues never yields Checked, and says why", async () => {
    const { verdict, checks } = combineVerdict(goodChecks(), FAIL_NO_ISSUES);
    expect(verdict).toBe("fail");
    expect(aiRow(checks)).toMatchObject({ status: "failed", evidence: expect.stringContaining("without naming") });

    const result = resultOf(await run(FAIL_NO_ISSUES));
    expect(result).toMatchObject({ outcome: "unresolved", rounds: 1, agentCalls: 3 });
    expect(result.note).toMatch(/failed the plan without naming a problem/);
  });

  it("a pass with advisory suggestions only is Checked and keeps the suggestions as evidence", async () => {
    const { verdict, checks } = combineVerdict(goodChecks(), PASS_ADVISORY);
    expect(verdict).toBe("pass");
    expect(aiRow(checks)).toMatchObject({ status: "passed", evidence: "No blocking issues · 1 suggestion" });
    expect(checks.find((c) => c.id === "ai-suggestions")).toMatchObject({
      status: "warning",
      required: false,
      evidence: "No setup slot before the opening. Fix: Add 30 minutes of setup",
    });

    const result = resultOf(await run(PASS_ADVISORY));
    expect(result).toMatchObject({ outcome: "checked", rounds: 1, note: null, openIssues: [] });
    expect(result.checks.find((c) => c.id === "ai-suggestions")?.status).toBe("warning");
  });

  it("a pass that lists a blocking issue is treated as a fail and the issue goes back", async () => {
    const { verdict, checks } = combineVerdict(goodChecks(), PASS_BLOCKING);
    expect(verdict).toBe("fail");
    expect(aiRow(checks)).toMatchObject({ status: "failed", evidence: "Said pass but listed 1 blocking issue · treated as a fail" });

    const events = await run(PASS_BLOCKING, GOOD, [
      { agent: "workhorse", respond: { schedule: WITH_SETUP, changes: [{ section: "schedule", note: "Added setup" }] } },
      { agent: "devils-advocate", respond: { ...AI_PASS, resolvedIssueIds: ["ai:1:1"] } },
    ]);
    expect(events.find((e) => e.type === "sent_back")).toMatchObject({ sections: ["schedule"] });
    const result = resultOf(events);
    expect(result).toMatchObject({ outcome: "checked", rounds: 2 });
    expect(result.plan.schedule[0]).toEqual(WITH_SETUP[0]);
    expect(result.checks.find((c) => c.id === "no-overlaps")?.status).toBe("passed");
  });

  it("an AI pass never outweighs a failed deterministic check", async () => {
    const { verdict, checks } = combineVerdict(overBudgetChecks(), AI_PASS);
    expect(verdict).toBe("fail");
    expect(aiRow(checks)?.status).toBe("passed");
    expect(checks.find((c) => c.id === "within-budget")?.status).toBe("failed");

    const stillOver = { budget: DRAFT_V1.budget, changes: [{ section: "budget" as const, note: "No change" }] };
    const result = resultOf(await run(AI_PASS, DRAFT_V1, [
      { agent: "workhorse", respond: stillOver },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: stillOver },
      { agent: "devils-advocate", respond: AI_PASS },
    ]));
    expect(result.outcome).not.toBe("checked");
    expect(result.outcome).toBe("needs_decision");
    expect(result.checks.find((c) => c.id === "within-budget")?.status).toBe("failed");
  });

  it("still repairs normally after the fix (regression guard)", async () => {
    const { model } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: DRAFT_V1 },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: REVISION_V2 },
      { agent: "devils-advocate", respond: AI_PASS },
    ]);
    expect(resultOf(await runAndCollect({ input: COLLEGE_FEST, model })).outcome).toBe("checked");
  });
});
