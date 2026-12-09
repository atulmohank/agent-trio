import { asSentence } from "@/lib/client/announce";
import type { RunState } from "@/lib/client/run-state";

type Props = { state: RunState; onRetry: () => void; onNew: () => void };

/** A clear stop with Retry. Never shows made-up results in place of a real plan. */
export function RunProblem({ state, onRetry, onNew }: Props) {
  if (state.status !== "failed" && state.status !== "interrupted") return null;
  const title = state.status === "interrupted" ? "Connection interrupted" : "Planning stopped";
  const detail = state.status === "interrupted"
    ? "The stream ended before the agents finished. Nothing above is a finished plan."
    : state.failure ?? "Something went wrong.";
  return (
    <div role="alert" className="flex flex-col gap-4 rounded-2xl border border-fail-line bg-fail p-6">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-fail-ink"><span aria-hidden="true">⚠</span>{title}</h2>
      <p className="text-ink">{asSentence(detail)} Retry starts a fresh run with the same details.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onRetry} className="rounded-xl bg-gold px-5 py-3 font-semibold text-night transition-colors hover:bg-[#f1c066] active:translate-y-px">Retry</button>
        <button type="button" onClick={onNew} className="rounded-xl border border-line px-5 py-3 font-semibold transition-colors hover:border-ink">Change details</button>
      </div>
    </div>
  );
}
