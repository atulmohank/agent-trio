import { describe, expect, it } from "vitest";
import { runCodeChecks } from "@/lib/checks/run-checks";
import { BROKEN_PLAN_AFTER_CHAIRS, BROKEN_PLAN_DRAFT, BROKEN_PLAN_INPUT } from "@/lib/fixtures/broken-plan";
import { assemblePlan } from "@/lib/plan/assemble";
import type { Revision } from "@/lib/schemas/agents";
import { AI_PASS } from "./support/college-fest";
import { resultOf, runAndCollect } from "./support/run";
import { scriptedModel } from "./support/scripted-model";

const ctx = { guests: 100, budgetLimit: 20_000, needsFood: true, needsSeating: true };
const opts = { previous: null, changeNotes: [] };

function statusOf(plan: typeof BROKEN_PLAN_DRAFT, id: string) {
  const checks = runCodeChecks(assemblePlan(plan, 1, "2027-01-01"), ctx, opts);
  return checks.find((c) => c.id === id);
}

describe("broken-plan fixture", () => {
  it("starts ₹400 under budget but 20 chairs short", () => {
    expect(statusOf(BROKEN_PLAN_DRAFT, "within-budget")).toMatchObject({
      status: "passed",
      evidence: "₹19,600 planned · ₹20,000 limit · ₹400 left",
    });
    expect(statusOf(BROKEN_PLAN_DRAFT, "seating-covers-guests")).toMatchObject({
      status: "failed",
      evidence: "80 seats for 100 guests · 20 short",
    });
  });

  it("regression: adding 20 chairs with no other adjustment triggers the budget check", () => {
    expect(statusOf(BROKEN_PLAN_AFTER_CHAIRS, "seating-covers-guests")?.status).toBe("passed");
    expect(statusOf(BROKEN_PLAN_AFTER_CHAIRS, "within-budget")).toMatchObject({
      status: "failed",
      evidence: "₹20,200 planned · ₹20,000 limit · ₹200 over",
    });
  });
});

describe("broken plan through the real review loop", () => {
  const naiveFix: Revision = {
    budget: BROKEN_PLAN_AFTER_CHAIRS.budget,
    changes: [{ section: "budget", note: "Added 20 chairs" }],
  };
  const properFix: Revision = {
    budget: BROKEN_PLAN_AFTER_CHAIRS.budget.map((item) =>
      item.name === "Banner and name tags" ? { ...item, unitPrice: 1_000 } : item,
    ),
    changes: [{ section: "budget", note: "Banner and name tags reduced to ₹1,000 with a smaller print run" }],
  };

  it("catches the chair shortage, then the ₹200 overspend the fix caused, then passes", async () => {
    const { model, calls } = scriptedModel([
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: naiveFix },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: properFix },
      { agent: "devils-advocate", respond: AI_PASS },
    ]);
    const events = await runAndCollect({ input: BROKEN_PLAN_INPUT, model, sample: "broken-plan" });

    expect(events.find((e) => e.type === "draft_submitted")).toMatchObject({ kind: "sample" });
    const reviews = events.filter((e) => e.type === "review_finished");
    const failedIds = reviews.map((e) => (e.type === "review_finished" ? e.issues.map((i) => i.id) : []));
    expect(failedIds).toEqual([["code:seating-covers-guests"], ["code:within-budget"], []]);
    const fixed = events.filter((e) => e.type === "fixed").map((e) => (e.type === "fixed" ? e.issues[0].id : ""));
    expect(fixed).toEqual(["code:seating-covers-guests", "code:within-budget"]);

    const result = resultOf(events);
    expect(result).toMatchObject({ outcome: "checked", rounds: 3, agentCalls: 5 });
    expect(result.plan.budgetTotal).toBe(20_000);
    expect(calls[0].agent).toBe("devils-advocate");
  });
});
