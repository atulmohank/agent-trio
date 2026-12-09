import { createGeminiCaller } from "@/lib/agents/gemini";
import { parseModelChain } from "@/lib/agents/model-chain";
import { todayIST } from "@/lib/format";
import { BROKEN_PLAN_INPUT } from "@/lib/fixtures/broken-plan";
import { PlanRequestSchema, type PlanRequest } from "@/lib/schemas/input";
import { createDeadline } from "@/lib/workflow/deadline";
import { runWorkflow } from "@/lib/workflow/run-workflow";
import { createEventStream } from "@/lib/workflow/stream";

export const maxDuration = 120;

/** Overall run deadline. Leaves headroom under maxDuration to send the final event. */
const RUN_DEADLINE_MS = 105_000;

function jsonError(status: number, error: string, details?: unknown): Response {
  return Response.json({ error, details }, { status });
}

async function readBody(request: Request): Promise<PlanRequest | Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Request body must be JSON");
  }
  const parsed = PlanRequestSchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
    return jsonError(400, "Check the event details and try again", details);
  }
  return parsed.data;
}

/** POST /api/plan — runs Mastermind → Workhorse → Devil's Advocate and streams NDJSON workflow events. */
export async function POST(request: Request): Promise<Response> {
  const body = await readBody(request);
  if (body instanceof Response) return body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return jsonError(503, "Planning is unavailable: the server has no Gemini API key configured");

  // The broken-plan sample always runs on its own labelled inputs.
  const sample = body.sample;
  const input = sample || !body.input ? BROKEN_PLAN_INPUT : body.input;
  const deadline = createDeadline(RUN_DEADLINE_MS, request.signal);

  const stream = createEventStream((emit) => {
    const model = createGeminiCaller({
      apiKey,
      models: parseModelChain(process.env.GEMINI_MODELS),
      remainingMs: deadline.remainingMs,
      onRetry: (agent, attempt, waitMs) => emit({ type: "retry_wait", agent, attempt, waitMs }),
      onFallback: (agent, from, to) => emit({ type: "model_fallback", agent, from, to }),
    });
    return runWorkflow({ input, model, emit, deadline, today: todayIST(), sample });
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
