import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FeedEntry } from "@/components/run/FeedItems";
import { ProgressCard } from "@/components/run/ProgressCard";
import { announce } from "@/lib/client/announce";
import type { AiReview } from "@/lib/schemas/agents";
import { AI_PASS, ASSIGNMENT, BUDGET_V2, COLLEGE_FEST, DRAFT_V1 } from "./support/college-fest";
import { replay } from "./support/feed";
import { runAndCollect } from "./support/run";
import { scriptedModel } from "./support/scripted-model";

afterEach(cleanup);

const ONE_BLOCKING: AiReview = {
  verdict: "fail",
  issues: [{ section: "schedule", problem: "No setup slot before the opening", fix: "Add 30 minutes of setup", blocking: true }],
  resolvedIssueIds: [],
};

/** The repair really adds a setup slot, ending exactly when registration starts (no overlap). */
const WITH_SETUP = [{ activity: "Setup and sound check", start: "08:00", end: "09:00" }, ...DRAFT_V1.schedule];

async function runWithOneAiIssue() {
  const { model } = scriptedModel([
    { agent: "mastermind", respond: ASSIGNMENT },
    { agent: "workhorse", respond: { ...DRAFT_V1, budget: BUDGET_V2 } },
    { agent: "devils-advocate", respond: ONE_BLOCKING },
    { agent: "workhorse", respond: { schedule: WITH_SETUP, changes: [{ section: "schedule", note: "Added setup" }] } },
    { agent: "devils-advocate", respond: { ...AI_PASS, resolvedIssueIds: ["ai:1:1"] } },
  ]);
  return runAndCollect({ input: COLLEGE_FEST, model });
}

describe("issue count", () => {
  it("one blocking AI issue shows as one problem in the review card, the hand-off and the progress card", async () => {
    const events = await runWithOneAiIssue();
    const review = events.find((e) => e.type === "review_finished" && e.round === 1);
    const atReview = replay(events.slice(0, events.indexOf(review!) + 1));
    const item = atReview.feed.find((i) => i.kind === "review")!;

    render(<ol><FeedEntry item={item} limit={50_000} /></ol>);
    expect(screen.getByText("Found 1 problem.")).toBeTruthy();
    expect(screen.queryByText(/Sending this back/)).toBeNull();
    expect(screen.queryByText("Devil's Advocate review")).toBeNull(); // summary row is not a second problem
    expect(screen.getByText("No setup slot before the opening")).toBeTruthy();
    expect(announce(atReview)).toContain("found 1 problem");
    cleanup();

    render(<ProgressCard state={atReview} />);
    expect(screen.getByText("1 problem in round 1")).toBeTruthy();
    cleanup();

    const handoff = replay(events).feed.find((i) => i.kind === "sent_back")!;
    render(<ol><FeedEntry item={handoff} limit={50_000} /></ol>);
    expect(screen.getByText("Sent back to Workhorse: schedule · 1 problem.")).toBeTruthy();
    const final = events.at(-1);
    expect(final?.type === "complete" && final.result.plan.schedule[0].activity).toBe("Setup and sound check");
  });

  it("only a real sent_back event announces the hand-off", async () => {
    const events = await runWithOneAiIssue();
    const beforeHandoff = replay(events.slice(0, events.findIndex((e) => e.type === "sent_back")));
    expect(beforeHandoff.feed.some((i) => i.kind === "sent_back")).toBe(false);
    expect(announce(beforeHandoff)).not.toMatch(/Sent back/);
    const after = replay(events.slice(0, events.findIndex((e) => e.type === "sent_back") + 1));
    expect(announce(after)).toMatch(/Sent back to Workhorse: schedule/);
  });

  it("explains a fail that names no issue instead of counting zero problems", async () => {
    const { model } = scriptedModel([
      { agent: "mastermind", respond: ASSIGNMENT },
      { agent: "workhorse", respond: { ...DRAFT_V1, budget: BUDGET_V2 } },
      { agent: "devils-advocate", respond: { verdict: "fail", issues: [], resolvedIssueIds: [] } },
    ]);
    const events = await runAndCollect({ input: COLLEGE_FEST, model });
    const item = replay(events.filter((e) => e.type !== "complete")).feed.find((i) => i.kind === "review")!;
    render(<ol><FeedEntry item={item} limit={50_000} /></ol>);
    expect(screen.getByText("Review did not pass.")).toBeTruthy();
    expect(screen.getByText("Failed the plan without naming a blocking issue")).toBeTruthy();
    expect(announce(replay(events.filter((e) => e.type !== "complete")))).toBe("Round 1 review did not pass: Failed the plan without naming a blocking issue.");
  });
});
