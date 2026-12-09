import type { ModelCaller } from "@/lib/agents/model";
import type { EventInput } from "@/lib/schemas/input";
import { isTerminal, type RunResult, type WorkflowEvent } from "@/lib/schemas/events";
import { createDeadline } from "@/lib/workflow/deadline";
import { runWorkflow } from "@/lib/workflow/run-workflow";

type RunArgs = { input: EventInput; model: ModelCaller; deadlineMs?: number; sample?: "broken-plan" };

export async function runAndCollect(args: RunArgs): Promise<WorkflowEvent[]> {
  const events: WorkflowEvent[] = [];
  await runWorkflow({
    input: args.input,
    model: args.model,
    emit: (event) => events.push(event),
    deadline: createDeadline(args.deadlineMs ?? 5_000),
    today: "2027-01-01",
    sample: args.sample,
  });
  return events;
}

export function terminalEvents(events: WorkflowEvent[]): WorkflowEvent[] {
  return events.filter(isTerminal);
}

export function resultOf(events: WorkflowEvent[]): RunResult {
  const last = events.at(-1);
  if (last?.type !== "complete") throw new Error(`Run did not complete: ${JSON.stringify(last)}`);
  return last.result;
}

export function checkStatus(result: RunResult, id: string): string | undefined {
  return result.checks.find((c) => c.id === id)?.status;
}
