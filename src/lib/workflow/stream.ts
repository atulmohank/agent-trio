import { isTerminal, type WorkflowEvent } from "@/lib/schemas/events";

const encoder = new TextEncoder();

/**
 * Turn a workflow run into an NDJSON stream: one JSON event per line, sent as it happens.
 * Guarantees exactly one terminal event: extra ones are dropped, and a run that ends
 * without one gets a "failed" event.
 */
export function createEventStream(run: (emit: (event: WorkflowEvent) => void) => Promise<void>): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let finished = false;
      const emit = (event: WorkflowEvent) => {
        if (finished) return;
        if (isTerminal(event)) finished = true;
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      };
      try {
        await run(emit);
      } catch {
        emit({ type: "failed", reason: "Something went wrong while planning. Try again.", retryable: true });
      }
      emit({ type: "failed", reason: "The run ended without a result. Try again.", retryable: true });
      controller.close();
    },
  });
}
