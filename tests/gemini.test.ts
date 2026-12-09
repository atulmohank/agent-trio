import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

type GenerateArgs = { model: string };
const generateContent = vi.fn<(args: GenerateArgs) => Promise<{ text: string }>>();
const constructorArgs: unknown[] = [];

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
    constructor(options: unknown) {
      constructorArgs.push(options);
    }
  },
}));

const { createGeminiCaller } = await import("@/lib/agents/gemini");

const overloaded = Object.assign(new Error("High demand"), { status: 503 });
const request = {
  agent: "mastermind" as const,
  system: "s",
  prompt: "p",
  schema: z.object({ ok: z.boolean() }),
  signal: new AbortController().signal,
};

function caller() {
  const onFallback = vi.fn();
  const onRetry = vi.fn();
  const call = createGeminiCaller({
    apiKey: "test",
    model: "main-model",
    fallbackModel: "backup-model",
    remainingMs: () => 60_000,
    onRetry,
    onFallback,
  });
  return { call, onFallback, onRetry };
}

beforeEach(() => {
  generateContent.mockReset();
  constructorArgs.length = 0;
});

describe("Gemini caller", () => {
  it("turns off the SDK's hidden retries so ours stay bounded and visible", () => {
    caller();
    expect(constructorArgs[0]).toMatchObject({ httpOptions: { retryOptions: { attempts: 1 } } });
  });

  it("switches to the fallback model when the main model is overloaded, and keeps it", async () => {
    generateContent.mockRejectedValueOnce(overloaded).mockResolvedValue({ text: '{"ok":true}' });
    const { call, onFallback } = caller();
    await expect(call(request)).resolves.toEqual({ ok: true });
    await call(request);
    expect(generateContent.mock.calls.map(([args]) => args.model)).toEqual(["main-model", "backup-model", "backup-model"]);
    expect(onFallback).toHaveBeenCalledWith("mastermind", "main-model", "backup-model");
  });

  it("switches to the fallback when the main model is too slow", async () => {
    generateContent.mockImplementationOnce(
      ({ config }: GenerateArgs & { config?: { abortSignal?: AbortSignal } }) =>
        new Promise((_, reject) => config?.abortSignal?.addEventListener("abort", () => reject(new Error("aborted")))),
    );
    generateContent.mockResolvedValue({ text: '{"ok":true}' });
    const onFallback = vi.fn();
    const call = createGeminiCaller({
      apiKey: "test",
      model: "main-model",
      fallbackModel: "backup-model",
      mainTimeoutMs: 20,
      remainingMs: () => 60_000,
      onRetry: vi.fn(),
      onFallback,
    });
    await expect(call(request)).resolves.toEqual({ ok: true });
    expect(onFallback).toHaveBeenCalledWith("mastermind", "main-model", "backup-model");
  });

  it("reports a clear error when every model is busy", async () => {
    generateContent.mockRejectedValue(overloaded);
    const { call, onRetry } = caller();
    await expect(call(request)).rejects.toThrow("Gemini is busy right now. Try again in a minute.");
    expect(onRetry).toHaveBeenCalledTimes(2);
  }, 15_000);
});
