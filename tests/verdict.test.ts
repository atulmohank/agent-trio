import { describe, expect, it } from "vitest";
import { combineVerdict, runCodeChecks, sectionsToFix } from "@/lib/checks/run-checks";
import { assemblePlan } from "@/lib/plan/assemble";
import type { AiReview } from "@/lib/schemas/agents";
import { AI_PASS, BUDGET_V2, DRAFT_V1 } from "./support/college-fest";

const ctx = { guests: 150, budgetLimit: 50_000, needsFood: true, needsSeating: false };
const opts = { previous: null, changeNotes: [] };

describe("combined verdict", () => {
  it("an AI pass cannot override a failed code check", () => {
    const overBudget = assemblePlan(DRAFT_V1, 1, "2027-01-01");
    const { verdict, checks } = combineVerdict(runCodeChecks(overBudget, ctx, opts), AI_PASS);
    expect(verdict).toBe("fail");
    expect(checks.find((c) => c.id === "ai-review")?.status).toBe("passed");
    expect(checks.find((c) => c.id === "within-budget")?.status).toBe("failed");
  });

  it("a blocking AI issue fails a plan whose code checks all pass", () => {
    const fixed = assemblePlan({ ...DRAFT_V1, budget: BUDGET_V2 }, 1, "2027-01-01");
    const review: AiReview = {
      verdict: "fail",
      issues: [{ section: "checklist", problem: "No task to book sound", fix: "Add it", blocking: true }],
      resolvedIssueIds: [],
    };
    expect(combineVerdict(runCodeChecks(fixed, ctx, opts), review).verdict).toBe("fail");
  });

  it("is Pending, not passed, before the AI has answered", () => {
    const fixed = assemblePlan({ ...DRAFT_V1, budget: BUDGET_V2 }, 1, "2027-01-01");
    const { verdict, checks } = combineVerdict(runCodeChecks(fixed, ctx, opts), null);
    expect(verdict).toBe("fail");
    expect(checks.find((c) => c.id === "ai-review")?.status).toBe("pending");
  });

  it("passes only when every required check passes", () => {
    const fixed = assemblePlan({ ...DRAFT_V1, budget: BUDGET_V2 }, 1, "2027-01-01");
    expect(combineVerdict(runCodeChecks(fixed, ctx, opts), AI_PASS).verdict).toBe("pass");
  });
});

describe("sections sent back", () => {
  it("sends back only the section that failed", () => {
    const overBudget = assemblePlan(DRAFT_V1, 1, "2027-01-01");
    const { checks } = combineVerdict(runCodeChecks(overBudget, ctx, opts), AI_PASS);
    expect(sectionsToFix(checks, AI_PASS, overBudget)).toEqual(["budget"]);
  });
});
