import "server-only";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { AgentName } from "@/lib/schemas/events";
import { AgentError, agentLabel, parseModelJson, type ModelCaller, type ModelRequest } from "./model";
import { isRetryable, statusOf, withTransientRetry } from "./retry";

export const DEFAULT_MODEL = "gemini-3.5-flash";
/** Used for the rest of the run when the main model is overloaded (HTTP 503) or too slow. */
export const DEFAULT_FALLBACK_MODEL = "gemini-3.8-flash";
/** A model call slower than this is cancelled and retried on the other model, to protect the run deadline. */
export const DEFAULT_MAIN_TIMEOUT_MS = 30_000;

/** A call cut off for being too slow. Status 503 so the bounded retry treats it like "overloaded". */
class SlowModelError extends Error {
  readonly status = 503;
  constructor(model: string) {
    super(`${model} took too long`);
  }
}

type GeminiOptions = {
  apiKey: string;
  model?: string;
  fallbackModel?: string;
  mainTimeoutMs?: number;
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

function toAgentError(agent: AgentName, error: unknown, signal: AbortSignal): AgentError {
  if (error instanceof AgentError) return error;
  if (signal.aborted) return new AgentError(agent, "timeout", `${agentLabel(agent)} ran out of time`);
  if (isRetryable(error)) return new AgentError(agent, "api", "Gemini is busy right now. Try again in a minute.");
  const status = statusOf(error);
  return new AgentError(agent, "api", `${agentLabel(agent)} call failed${status ? ` (HTTP ${status})` : ""}`);
}

/**
 * Effective [primary, fallback]. Env overrides win, but the two are always different:
 * if both resolve to the same model, the fallback becomes the other default.
 */
export function resolveModels(model?: string, fallback?: string): [string, string] {
  const primary = model?.trim() || DEFAULT_MODEL;
  const backup = fallback?.trim() || DEFAULT_FALLBACK_MODEL;
  if (backup !== primary) return [primary, backup];
  return [primary, primary === DEFAULT_MODEL ? DEFAULT_FALLBACK_MODEL : DEFAULT_MODEL];
}

/** Server-side only. The key comes from the environment and is never logged or sent to the client. */
export function createGeminiCaller(opts: GeminiOptions): ModelCaller {
  // SDK-level retries are off: our own retry is bounded, visible in the feed and counts toward the deadline.
  const ai = new GoogleGenAI({ apiKey: opts.apiKey, httpOptions: { retryOptions: { attempts: 1 } } });
  const models = resolveModels(opts.model, opts.fallbackModel);
  let active = 0;

  async function once<T>(req: ModelRequest<T>, signal: AbortSignal): Promise<T> {
    const response = await ai.models.generateContent({ model: models[active], contents: req.prompt, config: requestConfig(req, signal) });
    return parseModelJson(req.agent, response.text ?? "", req.schema);
  }

  /**
   * Every attempt has a time limit. If the model in use is overloaded (503/429) or too slow,
   * switch to the other model and let the bounded retry try again there. On success the
   * model in use is kept for the rest of the run.
   */
  async function withFallback<T>(req: ModelRequest<T>): Promise<T> {
    const slow = AbortSignal.timeout(opts.mainTimeoutMs ?? DEFAULT_MAIN_TIMEOUT_MS);
    try {
      return await once(req, AbortSignal.any([req.signal, slow]));
    } catch (error) {
      if (req.signal.aborted || !(slow.aborted || isRetryable(error))) throw error;
      const from = models[active];
      active = 1 - active;
      opts.onFallback(req.agent, from, models[active]);
      throw slow.aborted ? new SlowModelError(from) : error;
    }
  }

  return async function call<T>(req: ModelRequest<T>): Promise<T> {
    try {
      return await withTransientRetry(() => withFallback(req), {
        signal: req.signal,
        remainingMs: opts.remainingMs,
        maxRetries: 2,
        baseDelayMs: 2_000,
        onRetry: (attempt, waitMs) => opts.onRetry(req.agent, attempt, waitMs),
      });
    } catch (error) {
      throw toAgentError(req.agent, error, req.signal);
    }
  };
}
