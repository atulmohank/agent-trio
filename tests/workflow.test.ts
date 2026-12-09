import { describe, expect, it } from "vitest";
import type { Revision } from "@/lib/schemas/agents";
import { AI_PASS, ASSIGNMENT, BUDGET_V2, COLLEGE_FEST, DRAFT_V1, line, REVISION_V2 } from "./support/college-fest";
import { checkStatus, resultOf, runAndCollect, terminalEvents } from "./support/run";
import { hangUntilAborted, scriptedModel } from "./support/scripted-model";

const OVER_BUDGET_REVISION: Revision = {
  budget: [...BUDGET_V2, line("Extra lights", "sound", 1, 4_000)],
  changes: [{ section: "budget", note: "Added extra lights" }],
};

describe("college fest: ₹54,000 draft repaired to ₹50,000", () => {
  it("fails on numbers, sends only the budget back, and Devil's Advocate marks it Fixed", async () => {
    const { model, calls } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: DRAFT_V1 },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: { ...REVISION_V2, schedule: [] } },
      { agent: "devils-advocate", respond: AI_PASS },
    ]);
    const events = await runAndCollect({ input: COLLEGE_FEST, model });

    const firstReview = events.find((e) => e.type === "review_finished" && e.round === 1);
    expect(firstReview).toMatchObject({ verdict: "fail" });
    const failed = firstReview?.type === "review_finished" ? firstReview.checks.find((c) => c.id === "within-budget") : null;
    expect(failed?.evidence).toBe("₹54,000 planned · ₹50,000 limit · ₹4,000 over");
    expect(events.find((e) => e.type === "sent_back")).toMatchObject({ sections: ["budget"] });
    const fixed = events.find((e) => e.type === "fixed");
    expect(fixed?.type === "fixed" && fixed.issues.map((i) => i.id)).toContain("code:within-budget");

    const result = resultOf(events);
    expect(result).toMatchObject({ outcome: "checked", rounds: 2, agentCalls: 5, passedFirstReview: false });
    expect(result.plan.budgetTotal).toBe(50_000);
    expect(result.firstDraft.budgetTotal).toBe(54_000);
    expect(result.plan.schedule).toHaveLength(7); // a section that wasn't sent back is never replaced
    expect(terminalEvents(events)).toHaveLength(1);
    expect(calls.map((c) => c.agent)).toEqual(["mastermind", "workhorse", "devils-advocate", "workhorse", "devils-advocate"]);
  });

  it("passes on first review when nothing fails", async () => {
    const { model } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: { ...DRAFT_V1, budget: BUDGET_V2 } },
      { agent: "devils-advocate", respond: AI_PASS },
    ]);
    const result = resultOf(await runAndCollect({ input: COLLEGE_FEST, model }));
    expect(result).toMatchObject({ outcome: "checked", rounds: 1, agentCalls: 3, passedFirstReview: true });
  });
});

describe("repair loop", () => {
  it("catches a repair that introduces a new failure and sends it back again", async () => {
    const shortOnFood: Revision = {
      budget: BUDGET_V2.map((item) => (item.category === "food" ? { ...item, quantity: 100 } : item)),
      changes: [{ section: "budget", note: "Cut Food, Venue & stage, Sound & lights, Decor, Printing & publicity" }],
    };
    const { model } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: DRAFT_V1 },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: shortOnFood },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: REVISION_V2 },
      { agent: "devils-advocate", respond: AI_PASS },
    ]);
    const events = await runAndCollect({ input: COLLEGE_FEST, model });
    const round2 = events.find((e) => e.type === "review_finished" && e.round === 2);
    const food = round2?.type === "review_finished" ? round2.checks.find((c) => c.id === "food-covers-guests") : null;
    expect(food).toMatchObject({ status: "failed", evidence: "100 plates for 150 guests · 50 short" });
    expect(resultOf(events)).toMatchObject({ outcome: "checked", rounds: 3, agentCalls: 7 });
  });

  it("stops after 3 rounds and 7 calls and asks the organiser to decide", async () => {
    const { model, calls } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: DRAFT_V1 },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: OVER_BUDGET_REVISION },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: OVER_BUDGET_REVISION },
      { agent: "devils-advocate", respond: AI_PASS },
    ]);
    const result = resultOf(await runAndCollect({ input: COLLEGE_FEST, model }));
    expect(calls).toHaveLength(7);
    expect(result).toMatchObject({ outcome: "needs_decision", rounds: 3 });
    expect(result.decision?.shortfall).toBe(4_000);
    expect(result.decision?.choice).toContain("Raise the budget by ₹4,000 to ₹54,000");
  });
});

describe("deadline and failures", () => {
  it("returns the latest complete draft with the unfinished review Pending", async () => {
    const { model } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: { ...DRAFT_V1, budget: BUDGET_V2 } },
      { agent: "devils-advocate", respond: hangUntilAborted },
    ]);
    const events = await runAndCollect({ input: COLLEGE_FEST, model, deadlineMs: 100 });
    const result = resultOf(events);
    expect(result.outcome).toBe("incomplete");
    expect(result.note).toBe("Devil's Advocate ran out of time");
    expect(checkStatus(result, "ai-review")).toBe("pending");
    expect(checkStatus(result, "within-budget")).toBe("passed");
    expect(terminalEvents(events)).toHaveLength(1);
  });

  it("fails with a clear reason when no complete draft exists — never an empty plan", async () => {
    const { model } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: hangUntilAborted },
    ]);
    const events = await runAndCollect({ input: COLLEGE_FEST, model, deadlineMs: 100 });
    expect(events.at(-1)).toEqual({ type: "failed", reason: "Workhorse ran out of time", retryable: true });
    expect(events.some((e) => e.type === "complete" || e.type === "draft_submitted")).toBe(false);
  });

  it("fails cleanly when a model response doesn't match its schema", async () => {
    const { model } = scriptedModel([{ agent: "mastermind", respond: { summary: "no assignments" } }]);
    const events = await runAndCollect({ input: COLLEGE_FEST, model });
    expect(terminalEvents(events)).toEqual([expect.objectContaining({ type: "failed" })]);
  });
});
