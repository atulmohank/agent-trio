import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { AgentName } from "@/lib/schemas/events";
import { AgentError, agentLabel, parseModelJson, type ModelCaller, type ModelRequest } from "./model";
import { DEFAULT_MODEL_CHAIN } from "./model-chain";
import { isRetryable, statusOf, withTransientRetry } from "./retry";

/** A model call slower than this is cancelled and the next model in the chain is tried. */
export const DEFAULT_CALL_TIMEOUT_MS = 30_000;

/** Every model in the chain has failed this run. */
class ChainExhaustedError extends Error {
  constructor() {
    super("Every Gemini model in the chain has failed");
  }
}

/** A call cut off for being too slow. Status 503 so the bounded retry treats it like "overloaded". */
class SlowModelError extends Error {
  readonly status = 503;
  constructor(model: string) {
    super(`${model} took too long`);
  }
}

type GeminiOptions = {
  apiKey: string;
  /** Ordered model chain; see DEFAULT_MODEL_CHAIN. */
  models?: readonly string[];
  callTimeoutMs?: number;
  /** First wait before trying the next model; doubles each time. */
  retryDelayMs?: number;
  remainingMs: () => number;
  onRetry: (agent: AgentName, attempt: number, waitMs: number) => void;
  onFallback: (agent: AgentName, from: string, to: string) => void;
};

/** Gemini's structured output takes JSON Schema; drop the $schema key it doesn't need. */
function responseSchema<T>(schema: z.ZodType<T>): Record<string, unknown> {
  const json = z.toJSONSchema(schema, { io: "output" }) as Record<string, unknown>;
  delete json.$schema;
  return json;
}

function requestConfig<T>(req: ModelRequest<T>, abortSignal: AbortSignal) {
  return {
    systemInstruction: req.system,
    responseMimeType: "application/json",
    responseJsonSchema: responseSchema(req.schema),
    // Gemini 3 defaults to HIGH thinking, which pushed revisions past 30s. The code checks
    // verify every number anyway, so LOW keeps each agent turn fast enough for the deadline.
    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    abortSignal,
  };
}

function toAgentError(agent: AgentName, error: unknown, signal: AbortSignal, exhaustedOf: number | null): AgentError {
  if (error instanceof AgentError) return error;
  if (signal.aborted) return new AgentError(agent, "timeout", `${agentLabel(agent)} ran out of time`);
  if (exhaustedOf !== null) {
    return new AgentError(agent, "api", `All ${exhaustedOf} Gemini models are busy or out of free quota right now. Try again later.`);
  }
  if (isRetryable(error)) return new AgentError(agent, "api", "Gemini is busy right now. Try again in a minute.");
  const status = statusOf(error);
  return new AgentError(agent, "api", `${agentLabel(agent)} call failed${status ? ` (HTTP ${status})` : ""}`);
}

/** Server-side only. The key comes from the environment and is never logged or sent to the client. */
export function createGeminiCaller(opts: GeminiOptions): ModelCaller {
  // SDK-level retries are off: our own retry is bounded, visible in the feed and counts toward the deadline.
  const ai = new GoogleGenAI({ apiKey: opts.apiKey, httpOptions: { retryOptions: { attempts: 1 } } });
  const models = opts.models?.length ? opts.models : DEFAULT_MODEL_CHAIN;
  // Index of the model in use. It only moves forward: a model that hit its quota or stalled
  // is not asked again in this run, which protects the shared daily quota.
  let active = 0;
  const exhausted = () => active >= models.length;

  async function once<T>(req: ModelRequest<T>, signal: AbortSignal): Promise<T> {
    const response = await ai.models.generateContent({ model: models[active], contents: req.prompt, config: requestConfig(req, signal) });
    return parseModelJson(req.agent, response.text ?? "", req.schema);
  }

  /** One attempt on the model in use, with a time limit. On 429/503/slow, move to the next model and rethrow. */
  async function attempt<T>(req: ModelRequest<T>): Promise<T> {
    if (exhausted()) throw new ChainExhaustedError();
    const slow = AbortSignal.timeout(opts.callTimeoutMs ?? DEFAULT_CALL_TIMEOUT_MS);
    try {
      return await once(req, AbortSignal.any([req.signal, slow]));
    } catch (error) {
      if (req.signal.aborted || !(slow.aborted || isRetryable(error))) throw error;
      const from = models[active];
      active += 1;
      if (!exhausted()) opts.onFallback(req.agent, from, models[active]);
      throw slow.aborted ? new SlowModelError(from) : error;
    }
  }

  return async function call<T>(req: ModelRequest<T>): Promise<T> {
    try {
      return await withTransientRetry(() => attempt(req), {
        signal: req.signal,
        remainingMs: opts.remainingMs,
        // One try per model still in the chain, never more: the chain bounds the retries.
        maxRetries: Math.max(0, models.length - 1 - active),
        baseDelayMs: opts.retryDelayMs ?? 500,
        onRetry: (n, waitMs) => opts.onRetry(req.agent, n, waitMs),
      });
    } catch (error) {
      throw toAgentError(req.agent, error, req.signal, exhausted() ? models.length : null);
    }
  };
}
