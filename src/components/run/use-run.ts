"use client";

import { useEffect, useReducer } from "react";
import { INITIAL_RUN, runReducer, type RunState } from "@/lib/client/run-state";
import { PlanRequestError, streamPlan, type PlanRequestBody } from "@/lib/client/stream-plan";

const OFFLINE = "Couldn’t reach the planner. Check your connection, then retry.";

/** Runs one plan request for the life of the component. Mount a new one (new key) to retry. */
export function useRun(body: PlanRequestBody): RunState {
  const [state, dispatch] = useReducer(runReducer, INITIAL_RUN);

  useEffect(() => {
    const controller = new AbortController();
    const live = () => !controller.signal.aborted;
    streamPlan(body, (event) => live() && dispatch({ type: "event", event, at: Date.now() }), controller.signal)
      .then((end) => {
        if (live() && end === "interrupted") dispatch({ type: "interrupted" });
      })
      .catch((error: unknown) => {
        if (!live()) return;
        dispatch({ type: "error", message: error instanceof PlanRequestError ? error.message : OFFLINE });
      });
    return () => controller.abort();
  }, [body]);

  return state;
}
