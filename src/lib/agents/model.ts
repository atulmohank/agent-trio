import type { z } from "zod";
import type { AgentName } from "@/lib/schemas/events";

export type ModelRequest<T> = {
  agent: AgentName;
  system: string;
  prompt: string;
  schema: z.ZodType<T>;
  signal: AbortSignal;
};

/** One logical agent call. Real runs use Gemini; tests inject controlled responses. */
export type ModelCaller = <T>(request: ModelRequest<T>) => Promise<T>;

export type AgentErrorKind = "timeout" | "invalid_output" | "api";

export class AgentError extends Error {
  constructor(
    readonly agent: AgentName,
    readonly kind: AgentErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "AgentError";
  }
}

const AGENT_LABEL: Record<AgentName, string> = {
  mastermind: "Mastermind",
  workhorse: "Workhorse",
  "devils-advocate": "Devil's Advocate",
};

export function agentLabel(agent: AgentName): string {
  return AGENT_LABEL[agent];
}

/** Validate a model's JSON text against the agent's schema. Never trust unvalidated output. */
export function parseModelJson<T>(agent: AgentName, text: string, schema: z.ZodType<T>): T {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AgentError(agent, "invalid_output", `${agentLabel(agent)} returned text that isn't JSON`);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.join(".") || "response";
    throw new AgentError(agent, "invalid_output", `${agentLabel(agent)} returned an invalid ${where}: ${first?.message}`);
  }
  return parsed.data;
}
