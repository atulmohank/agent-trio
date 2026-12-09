import { z } from "zod";

/**
 * Gemini models confirmed working for this project's key (probed 9 Dec 2026), in the order
 * they are tried. The free tier allows ~20 requests per model per day, so a run that hits a
 * quota (429), an overloaded model (503) or a slow call moves on to the next model instead
 * of failing. The slowest confirmed model goes last.
 */
export const DEFAULT_MODEL_CHAIN: readonly string[] = [
  "gemini-3.5-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
];

const ModelId = z.string().regex(/^[a-z0-9][a-z0-9.-]{1,63}$/);

/**
 * The ordered chain from GEMINI_MODELS ("a,b,c"). Entries are trimmed, invalid ids and
 * duplicates are dropped, and an empty or missing value means the default chain.
 */
export function parseModelChain(value?: string): readonly string[] {
  const ids = (value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => ModelId.safeParse(id).success);
  const unique = [...new Set(ids)];
  return unique.length > 0 ? unique : DEFAULT_MODEL_CHAIN;
}
