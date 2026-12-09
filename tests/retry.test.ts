import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AgentError, parseModelJson } from "@/lib/agents/model";
import { withTransientRetry } from "@/lib/agents/retry";

const rateLimited = Object.assign(new Error("Too many requests"), { status: 429 });

function options(overrides: Partial<Parameters<typeof withTransientRetry>[1]> = {}) {
  return {
    signal: new AbortController().signal,
    remainingMs: () => 10_000,
    maxRetries: 2,
    baseDelayMs: 1,
    ...overrides,
  };
}

describe("429 retries", () => {
  it("retries a rate-limited call a bounded number of times", async () => {
    const fn = vi.fn().mockRejectedValueOnce(rateLimited).mockRejectedValueOnce(rateLimited).mockResolvedValue("ok");
    const onRetry = vi.fn();
    await expect(withTransientRetry(fn, options({ onRetry }))).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(3);
    expect(onRetry.mock.calls).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it("also retries a 503 (model overloaded)", async () => {
    const overloaded = Object.assign(new Error("High demand"), { status: 503 });
    const fn = vi.fn().mockRejectedValueOnce(overloaded).mockResolvedValue("ok");
    await expect(withTransientRetry(fn, options())).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("gives up after maxRetries", async () => {
    const fn = vi.fn().mockRejectedValue(rateLimited);
    await expect(withTransientRetry(fn, options())).rejects.toBe(rateLimited);
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not wait past the run deadline", async () => {
    const fn = vi.fn().mockRejectedValue(rateLimited);
    await expect(withTransientRetry(fn, options({ baseDelayMs: 5_000, remainingMs: () => 1_000 }))).rejects.toBe(rateLimited);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("does not retry other errors", async () => {
    const fn = vi.fn().mockRejectedValue(Object.assign(new Error("bad"), { status: 400 }));
    await expect(withTransientRetry(fn, options())).rejects.toThrow("bad");
    expect(fn).toHaveBeenCalledTimes(1);
  });
});

describe("model output validation", () => {
  const schema = z.object({ total: z.number() });

  it("accepts output that matches the schema", () => {
    expect(parseModelJson("workhorse", '{"total": 5}', schema)).toEqual({ total: 5 });
  });

  it("rejects non-JSON and schema mismatches as invalid output", () => {
    expect(() => parseModelJson("workhorse", "Sure! Here's the plan", schema)).toThrow(AgentError);
    expect(() => parseModelJson("workhorse", '{"total": "5"}', schema)).toThrow(/invalid total/);
  });
});
