import { afterEach, describe, expect, it, vi } from "vitest";
import { createNdjsonParser } from "@/lib/client/ndjson";
import { streamPlan } from "@/lib/client/stream-plan";
import type { WorkflowEvent } from "@/lib/schemas/events";
import { COLLEGE_FEST } from "./support/college-fest";

const started: WorkflowEvent = { type: "run_started", input: COLLEGE_FEST, maxRounds: 3, sample: null };
const failed: WorkflowEvent = { type: "failed", reason: "Mastermind ran out of time", retryable: true };

function streamOf(chunks: string[]): Response {
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(body, { status: 200, headers: { "Content-Type": "application/x-ndjson" } });
}

async function run(chunks: string[]) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(streamOf(chunks)));
  const events: WorkflowEvent[] = [];
  const end = await streamPlan({ input: COLLEGE_FEST }, (e) => events.push(e), new AbortController().signal);
  return { end, events };
}

afterEach(() => vi.unstubAllGlobals());

describe("NDJSON parser", () => {
  it("joins a record split across chunks", () => {
    const parser = createNdjsonParser();
    const line = JSON.stringify(started);
    expect(parser.push(line.slice(0, 10))).toEqual([]);
    expect(parser.push(`${line.slice(10)}\n`)).toEqual([started]);
  });

  it("returns several records that arrive in one chunk", () => {
    const parser = createNdjsonParser();
    expect(parser.push(`${JSON.stringify(started)}\n${JSON.stringify(failed)}\n`)).toEqual([started, failed]);
  });

  it("flushes a last record with no trailing newline", () => {
    const parser = createNdjsonParser();
    expect(parser.push(JSON.stringify(failed))).toEqual([]);
    expect(parser.flush()).toEqual([failed]);
  });
});

describe("streamPlan", () => {
  it("delivers events across awkward chunk boundaries and reports the terminal", async () => {
    const all = `${JSON.stringify(started)}\n${JSON.stringify(failed)}\n`;
    const { end, events } = await run([all.slice(0, 7), all.slice(7, 120), all.slice(120)]);
    expect(events).toEqual([started, failed]);
    expect(end).toBe("terminal");
  });

  it("reports an interrupted connection when the stream ends before a terminal event", async () => {
    const { end, events } = await run([`${JSON.stringify(started)}\n`]);
    expect(events).toEqual([started]);
    expect(end).toBe("interrupted");
  });

  it("throws the server's message on a non-200 response", async () => {
    const response = Response.json({ error: "Check the event details and try again" }, { status: 400 });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    await expect(streamPlan({ input: COLLEGE_FEST }, () => {}, new AbortController().signal)).rejects.toThrow(
      "Check the event details and try again",
    );
  });
});
