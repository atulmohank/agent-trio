export type RetryOptions = {
  signal: AbortSignal;
  /** Time left before the overall run deadline. Retry waits count toward it. */
  remainingMs: () => number;
  maxRetries: number;
  baseDelayMs: number;
  onRetry?: (attempt: number, waitMs: number) => void;
};

/** The HTTP status carried by an SDK error, or undefined for anything that is not one (timeouts, bugs). */
export function statusOf(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : undefined;
}

/** 429 (rate limit) and 503 (model overloaded) are temporary; anything else fails fast. */
export function isRetryable(error: unknown): boolean {
  const status = statusOf(error);
  return status === 429 || status === 503;
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

/**
 * Retry only on HTTP 429/503, a bounded number of times, with exponential backoff.
 * A retry is skipped if its wait would run past the overall deadline.
 */
export async function withTransientRetry<T>(fn: () => Promise<T>, opts: RetryOptions): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const waitMs = opts.baseDelayMs * 2 ** attempt;
      const canRetry = isRetryable(error) && attempt < opts.maxRetries && waitMs < opts.remainingMs();
      if (!canRetry) throw error;
      opts.onRetry?.(attempt + 1, waitMs);
      await sleep(waitMs, opts.signal);
    }
  }
}
