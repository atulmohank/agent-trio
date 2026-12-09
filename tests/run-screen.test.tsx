import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { reviewHeadline } from "@/lib/client/summary";
import type { RunResult, WorkflowEvent } from "@/lib/schemas/events";
import { AI_PASS, ASSIGNMENT, COLLEGE_FEST, DRAFT_V1, REVISION_V2 } from "./support/college-fest";
import { runAndCollect } from "./support/run";
import { scriptedModel } from "./support/scripted-model";

/** The stream is mocked: the test hands events to the screen one at a time. No network, no Gemini. */
const stream: { emit: (event: WorkflowEvent) => void } = { emit: () => {} };
vi.mock("@/lib/client/stream-plan", () => ({
  PlanRequestError: class extends Error {},
  streamPlan: (_body: unknown, onEvent: (event: WorkflowEvent) => void) => {
    stream.emit = onEvent;
    return new Promise(() => {});
  },
}));

const { RunScreen } = await import("@/components/run/RunScreen");

let events: WorkflowEvent[] = [];
beforeAll(async () => {
  const { model } = scriptedModel([
    { agent: "mastermind", respond: ASSIGNMENT },
    { agent: "workhorse", respond: DRAFT_V1 },
    { agent: "devils-advocate", respond: AI_PASS },
    { agent: "workhorse", respond: REVISION_V2 },
    { agent: "devils-advocate", respond: AI_PASS },
  ]);
  events = await runAndCollect({ input: COLLEGE_FEST, model });
});
afterEach(cleanup);

const send = (event: WorkflowEvent) => act(() => stream.emit(event));
const status = () => screen.getByRole("status").textContent;

function renderRun() {
  render(
    <>
      <button type="button">Elsewhere</button>
      <RunScreen body={{ input: COLLEGE_FEST }} onRetry={() => {}} onNew={() => {}} />
    </>,
  );
  const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
  elsewhere.focus();
  return elsewhere;
}

describe("RunScreen with a mocked stream", () => {
  it("focuses the run heading when a run starts and when returning from the result to the feed", () => {
    render(<RunScreen body={{ input: COLLEGE_FEST }} onRetry={() => {}} onNew={() => {}} />);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: /The trio is planning/ }));

    for (const event of events) send(event);
    fireEvent.click(screen.getByRole("button", { name: "See how the agents got here" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "The trio is planning your College fest" }));
    fireEvent.click(screen.getByRole("button", { name: "Back to the plan" }));
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "College fest plan, ready" }));
  });

  it("announces a stopped run once, through the alert only", () => {
    renderRun();
    send(events[0]);
    send({ type: "failed", reason: "Every Gemini model is out of quota", retryable: true });
    expect(screen.getByRole("alert").textContent).toContain("Every Gemini model is out of quota.");
    expect(status()).toBe("");
  });

  it("announces feed updates without moving focus, then focuses the plan title and announces the outcome", () => {
    const elsewhere = renderRun();
    const feed = events.filter((e) => e.type !== "complete");
    for (const event of feed) send(event);
    expect(document.activeElement).toBe(elsewhere);
    expect(status()).toMatch(/Round 2 review passed/);

    send(events.at(-1)!);
    const title = screen.getByRole("heading", { level: 1, name: "College fest plan, ready" });
    expect(document.activeElement).toBe(title);
    expect(status()).toBe("Planning finished: Checked.");
  });

  it("switches between the first draft and the reviewed plan", () => {
    renderRun();
    for (const event of events) send(event);
    const first = screen.getByRole("button", { name: "First draft" });
    const reviewed = screen.getByRole("button", { name: "Reviewed plan" });
    expect(reviewed.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText(/Total ₹50,000 of ₹50,000/)).toBeTruthy();
    expect(screen.getByText("₹4,000 over in the first draft → within budget after review")).toBeTruthy();

    fireEvent.click(first);
    expect(first.getAttribute("aria-pressed")).toBe("true");
    expect(reviewed.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText(/Total ₹54,000 of ₹50,000/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "First draft checks" })).toBeTruthy();

    fireEvent.click(reviewed);
    expect(screen.getByRole("heading", { name: "Checked by Devil’s Advocate" })).toBeTruthy();
  });
});

describe("review headline before the AI answers", () => {
  it("never says review found issues while the AI review is still pending", () => {
    const final = events.at(-1);
    if (final?.type !== "complete") throw new Error("no result");
    const pending = final.result.checks.map((c) => (c.id === "ai-review" ? { ...c, status: "pending" as const } : c));
    const unchanged: RunResult = { ...final.result, outcome: "incomplete", plan: final.result.firstDraft, checks: pending };
    expect(reviewHeadline(unchanged, 50_000)).toBe("Review not finished; the plan did not change");
    expect(reviewHeadline({ ...unchanged, plan: final.result.plan }, 50_000)).toBe("Review changed the budget; the last review did not finish");
  });
});
