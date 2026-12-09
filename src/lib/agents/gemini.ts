import "server-only";
import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import type { AgentName } from "@/lib/schemas/events";
import { AgentError, agentLabel, parseModelJson, type ModelCaller, type ModelRequest } from "./model";
import { isRetryable, statusOf, withTransientRetry } from "./retry";

export const DEFAULT_MODEL = "gemini-3.8-flash";
/** Used for the rest of the run when the main model reports it is overloaded (HTTP 503). */
export const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash";
/** A main-model call slower than this is cancelled and retried on the fallback, to protect the run deadline. */
export const DEFAULT_MAIN_TIMEOUT_MS = 20_000;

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

/** Server-side only. The key comes from the environment and is never logged or sent to the client. */
export function createGeminiCaller(opts: GeminiOptions): ModelCaller {
  // SDK-level retries are off: our own retry is bounded, visible in the feed and counts toward the deadline.
  const ai = new GoogleGenAI({ apiKey: opts.apiKey, httpOptions: { retryOptions: { attempts: 1 } } });
  const models = [...new Set([opts.model || DEFAULT_MODEL, opts.fallbackModel || DEFAULT_FALLBACK_MODEL])];
  let active = 0;

  async function once<T>(req: ModelRequest<T>, signal: AbortSignal): Promise<T> {
    const response = await ai.models.generateContent({ model: models[active], contents: req.prompt, config: requestConfig(req, signal) });
    return parseModelJson(req.agent, response.text ?? "", req.schema);
  }

  /**
   * If the main model is overloaded (503) or too slow (over mainTimeoutMs), switch to the
   * fallback once and keep it for the rest of the run.
   */
  async function withFallback<T>(req: ModelRequest<T>): Promise<T> {
    const canFallBack = active < models.length - 1;
    const slow = AbortSignal.timeout(opts.mainTimeoutMs ?? DEFAULT_MAIN_TIMEOUT_MS);
    try {
      return await once(req, canFallBack ? AbortSignal.any([req.signal, slow]) : req.signal);
    } catch (error) {
      const tooSlow = slow.aborted && !req.signal.aborted;
      if (!canFallBack || (statusOf(error) !== 503 && !tooSlow)) throw error;
      active += 1;
      opts.onFallback(req.agent, models[active - 1], models[active]);
      return once(req, req.signal);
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
