import { problemCount, problemsText } from "@/lib/client/issues";
import type { RunState } from "@/lib/client/run-state";

type Step = { label: string; status: "Done" | "In progress" | "Waiting" | "Failed"; note?: string };

const MARK: Record<Step["status"], string> = { Done: "✓", "In progress": "◌", Waiting: "·", Failed: "✕" };
const TONE: Record<Step["status"], string> = { Done: "text-teal", "In progress": "text-gold", Waiting: "text-muted", Failed: "text-fail-ink" };

function steps(state: RunState): Step[] {
  const has = (kind: string) => state.feed.some((i) => i.kind === kind);
  const reviews = state.feed.filter((i) => i.kind === "review");
  const last = reviews.at(-1);
  const finished = state.status === "complete";
  const now = (busy: boolean, done: boolean): Step["status"] => (done ? "Done" : busy ? "In progress" : "Waiting");
  const review: Step = last
    ? { label: "Check every number", status: last.verdict === "pass" ? "Done" : "Failed", note: last.verdict === "fail" ? `${problemCount(last.issues) > 0 ? problemsText(last.issues) : "Did not pass"} in round ${last.round}` : undefined }
    : { label: "Check every number", status: now(state.active?.agent === "devils-advocate", false) };
  const out: Step[] = [
    { label: "Assign the work", status: now(state.active?.agent === "mastermind", has("assigned") || has("draft")) },
    { label: "Build the plan", status: now(state.active?.agent === "workhorse", has("draft")) },
    review,
  ];
  if (has("sent_back")) out.push({ label: "Fix and recheck", status: finished || last?.verdict === "pass" ? "Done" : "In progress" });
  return out;
}

export function ProgressCard({ state }: { state: RunState }) {
  return (
    <section aria-labelledby="pr-title" className="rounded-2xl border border-line bg-surface p-5">
      <h2 id="pr-title" className="mb-3 text-base font-semibold">Progress</h2>
      <ol className="flex flex-col gap-3 text-sm">
        {steps(state).map((s) => (
          <li key={s.label} className="flex gap-3">
            <span aria-hidden="true" className={`w-4 text-center ${TONE[s.status]}`}>{MARK[s.status]}</span>
            <span className="flex flex-col">
              <span>{s.label} <span className={`${TONE[s.status]} text-xs`}>· {s.status}</span></span>
              {s.note ? <span className="text-xs text-fail-ink">{s.note}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
