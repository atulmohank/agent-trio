export type Deadline = {
  /** Aborts when the overall run deadline passes or the client disconnects. */
  signal: AbortSignal;
  remainingMs: () => number;
};

/**
 * One deadline for a whole run. `signal` aborts after `ms` or when `parent` aborts (client gone),
 * whichever comes first; `remainingMs` never goes below 0, so retry waits can be capped by it.
 */
export function createDeadline(ms: number, parent?: AbortSignal): Deadline {
  const endsAt = Date.now() + ms;
  const signals = [AbortSignal.timeout(ms)];
  if (parent) signals.push(parent);
  return {
    signal: AbortSignal.any(signals),
    remainingMs: () => Math.max(0, endsAt - Date.now()),
  };
}
