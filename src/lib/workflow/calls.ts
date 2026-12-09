import { AgentError, agentLabel } from "@/lib/agents/model";
import type { AgentName } from "@/lib/schemas/events";
import { MAX_AGENT_CALLS, type RunOptions, type RunState } from "./types";

/** Rejects as soon as the run deadline passes, even if the underlying call ignores its signal. */
function whenAborted(signal: AbortSignal, agent: AgentName): Promise<never> {
  return new Promise((_, reject) => {
    const fail = () => reject(new AgentError(agent, "timeout", `${agentLabel(agent)} ran out of time`));
    if (signal.aborted) return fail();
    signal.addEventListener("abort", fail, { once: true });
  });
}

/**
 * Every logical agent call goes through here: it enforces the 7-call budget and
 * refuses to start once the run deadline has passed. 429 retries happen inside one logical call.
 */
export async function countedCall<T>(
  opts: RunOptions,
  state: RunState,
  agent: AgentName,
  call: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const { signal } = opts.deadline;
  if (signal.aborted) throw new AgentError(agent, "timeout", "The run reached its time limit");
  if (state.calls >= MAX_AGENT_CALLS) {
    throw new AgentError(agent, "api", "The run reached its limit of 7 agent calls");
  }
  state.calls += 1;
  return Promise.race([call(signal), whenAborted(signal, agent)]);
}
