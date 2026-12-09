import { INITIAL_RUN, runReducer, type RunState } from "@/lib/client/run-state";
import type { WorkflowEvent } from "@/lib/schemas/events";

/** Replays real workflow events through the UI reducer, exactly as the browser would. */
export function replay(events: WorkflowEvent[]): RunState {
  return events.reduce((state, event, i) => runReducer(state, { type: "event", event, at: i }), INITIAL_RUN);
}
