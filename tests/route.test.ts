import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelCaller } from "@/lib/agents/model";
import { INITIAL_RUN, runReducer } from "@/lib/client/run-state";
import { BROKEN_PLAN_AFTER_CHAIRS, BROKEN_PLAN_INPUT } from "@/lib/fixtures/broken-plan";
import type { Revision } from "@/lib/schemas/agents";
import { isTerminal, type WorkflowEvent } from "@/lib/schemas/events";
import { AI_PASS, ASSIGNMENT, BUDGET_V2, COLLEGE_FEST, DRAFT_V1 } from "./support/college-fest";
import { scriptedModel } from "./support/scripted-model";

const holder: { model: ModelCaller | null } = { model: null };
vi.mock("@/lib/agents/gemini", () => ({ createGeminiCaller: () => holder.model }));

const { POST } = await import("@/app/api/plan/route");

function post(body: unknown): Promise<Response> {
  return POST(new Request("http://test/api/plan", { method: "POST", body: JSON.stringify(body) }));
}

async function* readEvents(response: Response): AsyncGenerator<WorkflowEvent> {
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line) yield JSON.parse(line) as WorkflowEvent;
  }
}

beforeEach(() => vi.stubEnv("GEMINI_API_KEY", "test-key"));
afterEach(() => vi.unstubAllEnvs());

describe("POST /api/plan", () => {
  it("streams an event before the run completes and ends with exactly one terminal event", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    holder.model = scriptedModel([
      { agent: "mastermind", respond: async () => (await gate, ASSIGNMENT) },
      { agent: "workhorse", respond: { ...DRAFT_V1, budget: BUDGET_V2 } },
      { agent: "devils-advocate", respond: AI_PASS },
    ]).model;

    const response = await post({ input: COLLEGE_FEST });
    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    const events: WorkflowEvent[] = [];
    for await (const event of readEvents(response)) {
      events.push(event);
      // Mastermind is still blocked here, so this event reached the client mid-run.
      if (events.length === 1) {
        expect(event.type).toBe("run_started");
        release();
      }
    }
    expect(events.filter(isTerminal)).toHaveLength(1);
    expect(events.at(-1)).toMatchObject({ type: "complete", result: { outcome: "checked" } });
  });

  it("rejects invalid inputs before any agent runs", async () => {
    const response = await post({ input: { ...COLLEGE_FEST, guests: 0, date: "20 Feb" } });
    expect(response.status).toBe(400);
    const body = (await response.json()) as { details: { path: string }[] };
    expect(body.details.map((d) => d.path).sort()).toEqual(["input.date", "input.guests"]);
  });

  it("refuses to run without a server-side Gemini key", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const response = await post({ input: COLLEGE_FEST });
    expect(response.status).toBe(503);
  });
});

describe("Try a broken plan (the landing button's request)", () => {
  const naiveFix: Revision = { budget: BROKEN_PLAN_AFTER_CHAIRS.budget, changes: [{ section: "budget", note: "Added 20 chairs" }] };
  const properFix: Revision = {
    budget: BROKEN_PLAN_AFTER_CHAIRS.budget.map((item) => (item.name === "Banner and name tags" ? { ...item, unitPrice: 1_000 } : item)),
    changes: [{ section: "budget", note: "Smaller print run for the banner and name tags" }],
  };

  it("runs the labelled sample through the real loop, and the feed shows the actual repair path", async () => {
    holder.model = scriptedModel([
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: naiveFix },
      { agent: "devils-advocate", respond: AI_PASS },
      { agent: "workhorse", respond: properFix },
      { agent: "devils-advocate", respond: AI_PASS },
    ]).model;

    const response = await post({ sample: "broken-plan" });
    let state = INITIAL_RUN;
    for await (const event of readEvents(response)) state = runReducer(state, { type: "event", event, at: 0 });

    expect(state).toMatchObject({ status: "complete", sample: "broken-plan", input: BROKEN_PLAN_INPUT });
    const path = state.feed.map((item) => (item.kind === "review" ? `review:${item.failed.map((c) => c.id).join(",") || "pass"}` : item.kind));
    expect(path).toEqual([
      "draft",
      "review:seating-covers-guests",
      "sent_back",
      "draft",
      "fixed",
      "review:within-budget",
      "sent_back",
      "draft",
      "fixed",
      "review:pass",
    ]);
    expect(state.result).toMatchObject({ outcome: "checked", rounds: 3 });
  });
});
