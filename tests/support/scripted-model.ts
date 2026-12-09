import type { ModelCaller, ModelRequest } from "@/lib/agents/model";
import type { AgentName } from "@/lib/schemas/events";

export type Step = {
  agent: AgentName;
  /** A response object, or a function that produces one (may wait on the signal). */
  respond: unknown | ((req: ModelRequest<unknown>) => unknown | Promise<unknown>);
};

export type ScriptedModel = { model: ModelCaller; calls: ModelRequest<unknown>[] };

/**
 * Controlled Gemini stand-in. Each call must match the next scripted agent, and every response
 * is validated with the request's Zod schema, exactly like a real response would be.
 */
export function scriptedModel(steps: Step[]): ScriptedModel {
  const calls: ModelRequest<unknown>[] = [];
  const model = (async (req: ModelRequest<unknown>) => {
    const step = steps[calls.length];
    calls.push(req);
    if (!step) throw new Error(`Unexpected extra call to ${req.agent}`);
    if (step.agent !== req.agent) throw new Error(`Expected ${step.agent}, got ${req.agent}`);
    const raw = typeof step.respond === "function" ? await step.respond(req) : step.respond;
    return req.schema.parse(raw);
  }) as ModelCaller;
  return { model, calls };
}

/** A response that never arrives until the run is aborted. */
export function hangUntilAborted(req: ModelRequest<unknown>): Promise<never> {
  return new Promise((_, reject) => {
    req.signal.addEventListener("abort", () => reject(req.signal.reason), { once: true });
  });
}
