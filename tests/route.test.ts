import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ModelCaller } from "@/lib/agents/model";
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
