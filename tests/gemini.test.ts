import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

type GenerateArgs = { model: string };
const generateContent = vi.fn<(args: GenerateArgs) => Promise<{ text: string }>>();
const constructorArgs: unknown[] = [];

vi.mock("@google/genai", () => ({
  ThinkingLevel: { LOW: "LOW" },
  GoogleGenAI: class {
    models = { generateContent };
    constructor(options: unknown) {
      constructorArgs.push(options);
    }
  },
}));

const { createGeminiCaller } = await import("@/lib/agents/gemini");
const { DEFAULT_MODEL_CHAIN, parseModelChain } = await import("@/lib/agents/model-chain");

const overloaded = Object.assign(new Error("High demand"), { status: 503 });
const outOfQuota = Object.assign(new Error("Quota exceeded"), { status: 429 });
const CHAIN = ["model-a", "model-b", "model-c"];
const modelsCalled = () => generateContent.mock.calls.map(([args]) => args.model);
const request = {
  agent: "mastermind" as const,
  system: "s",
  prompt: "p",
  schema: z.object({ ok: z.boolean() }),
  signal: new AbortController().signal,
};

function caller(overrides: { callTimeoutMs?: number; remainingMs?: () => number } = {}) {
  const onFallback = vi.fn();
  const onRetry = vi.fn();
  const call = createGeminiCaller({
    apiKey: "test",
    models: CHAIN,
    retryDelayMs: 1,
    remainingMs: () => 60_000,
    onRetry,
    onFallback,
    ...overrides,
  });
  return { call, onFallback, onRetry };
}

beforeEach(() => {
  generateContent.mockReset();
  constructorArgs.length = 0;
});

describe("Gemini caller", () => {
  it("asks for LOW thinking so agent turns stay fast", async () => {
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    await caller().call(request);
    expect(generateContent.mock.calls[0][0]).toMatchObject({ config: { thinkingConfig: { thinkingLevel: "LOW" } } });
  });

  it("turns off the SDK's hidden retries so ours stay bounded and visible", () => {
    caller();
    expect(constructorArgs[0]).toMatchObject({ httpOptions: { retryOptions: { attempts: 1 } } });
  });

  it("moves to the next model on 503, and keeps it for the rest of the run", async () => {
    generateContent.mockRejectedValueOnce(overloaded).mockResolvedValue({ text: '{"ok":true}' });
    const { call, onFallback } = caller();
    await expect(call(request)).resolves.toEqual({ ok: true });
    await call(request);
    expect(modelsCalled()).toEqual(["model-a", "model-b", "model-b"]);
    expect(onFallback).toHaveBeenCalledWith("mastermind", "model-a", "model-b");
  });

  it("moves along the chain on 429 (daily quota) and never goes back to a spent model", async () => {
    generateContent.mockRejectedValueOnce(outOfQuota).mockRejectedValueOnce(outOfQuota).mockResolvedValue({ text: '{"ok":true}' });
    const { call, onFallback, onRetry } = caller();
    await expect(call(request)).resolves.toEqual({ ok: true });
    await call(request);
    expect(modelsCalled()).toEqual(["model-a", "model-b", "model-c", "model-c"]);
    expect(onFallback.mock.calls.map((c) => c.slice(1))).toEqual([["model-a", "model-b"], ["model-b", "model-c"]]);
    expect(onRetry).toHaveBeenCalledTimes(2);
  });

  it("moves to the next model when a call is too slow", async () => {
    generateContent.mockImplementationOnce(
      ({ config }: GenerateArgs & { config?: { abortSignal?: AbortSignal } }) =>
        new Promise((_, reject) => config?.abortSignal?.addEventListener("abort", () => reject(new Error("aborted")))),
    );
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    const { call, onFallback } = caller({ callTimeoutMs: 20 });
    await expect(call(request)).resolves.toEqual({ ok: true });
    expect(onFallback).toHaveBeenCalledWith("mastermind", "model-a", "model-b");
  });

  it("stops with a clear message once every model in the chain is spent", async () => {
    generateContent.mockRejectedValue(outOfQuota);
    const { call } = caller();
    await expect(call(request)).rejects.toThrow("All 3 Gemini models are busy or out of free quota right now. Try again later.");
    expect(modelsCalled()).toEqual(CHAIN);
    // Later agent calls in the same run do not spend quota on spent models.
    await expect(call(request)).rejects.toThrow("All 3 Gemini models");
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it("does not try the next model when the wait would pass the run deadline", async () => {
    generateContent.mockRejectedValue(overloaded);
    const { call } = caller({ remainingMs: () => 0 });
    await expect(call(request)).rejects.toThrow("Gemini is busy right now. Try again in a minute.");
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("fails fast on a non-transient error without moving along the chain", async () => {
    generateContent.mockRejectedValue(Object.assign(new Error("Bad request"), { status: 400 }));
    const { call, onFallback } = caller();
    await expect(call(request)).rejects.toThrow("call failed (HTTP 400)");
    expect(onFallback).not.toHaveBeenCalled();
  });
});

describe("model chain config (GEMINI_MODELS)", () => {
  it("defaults to the confirmed models, fastest first", () => {
    expect(parseModelChain()).toEqual(DEFAULT_MODEL_CHAIN);
    expect(DEFAULT_MODEL_CHAIN[0]).toBe("gemini-3.5-flash");
  });

  it("reads an ordered, comma-separated list", () => {
    expect(parseModelChain(" gemini-x , gemini-y,gemini-z ")).toEqual(["gemini-x", "gemini-y", "gemini-z"]);
  });

  it("drops duplicates and invalid ids, and falls back to the default when nothing is left", () => {
    expect(parseModelChain("gemini-x,gemini-x,BAD ID,gemini-y")).toEqual(["gemini-x", "gemini-y"]);
    expect(parseModelChain(" , ")).toEqual(DEFAULT_MODEL_CHAIN);
  });
});
