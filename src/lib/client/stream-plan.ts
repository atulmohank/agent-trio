import type { WorkflowEvent } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import { createNdjsonParser } from "./ndjson";

export type PlanRequestBody = { input: EventInput } | { sample: "broken-plan" };

/** How the stream ended: with its terminal event, or cut off before one arrived. */
export type StreamEnd = "terminal" | "interrupted";

export class PlanRequestError extends Error {}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error ?? `Request failed (HTTP ${response.status})`;
  } catch {
    return `Request failed (HTTP ${response.status})`;
  }
}

function isEvent(value: unknown): value is WorkflowEvent {
  return typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string";
}

/** POST /api/plan and hand each workflow event to onEvent as soon as its line arrives. */
export async function streamPlan(
  body: PlanRequestBody,
  onEvent: (event: WorkflowEvent) => void,
  signal: AbortSignal,
): Promise<StreamEnd> {
  const response = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok || !response.body) throw new PlanRequestError(await errorMessage(response));

  const parser = createNdjsonParser();
  const decoder = new TextDecoder();
  const reader = response.body.getReader();
  let sawTerminal = false;
  const deliver = (records: unknown[]) => {
    for (const record of records.filter(isEvent)) {
      sawTerminal ||= record.type === "complete" || record.type === "failed";
      onEvent(record);
    }
  };
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      deliver(parser.push(decoder.decode(value, { stream: true })));
    }
    deliver(parser.push(decoder.decode()));
    deliver(parser.flush());
  } catch (error) {
    if (signal.aborted) throw error;
  }
  return sawTerminal ? "terminal" : "interrupted";
}
