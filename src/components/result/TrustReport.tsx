import type { CheckResult } from "@/lib/checks/types";
import { OUTCOME_LABEL } from "@/lib/client/summary";
import type { RunResult } from "@/lib/schemas/events";
import { StatusBadge } from "../ui/StatusBadge";
import { Card } from "./Card";
import type { PlanView } from "./ViewToggle";

function footer(result: RunResult): string {
  const rounds = `${result.rounds} round${result.rounds === 1 ? "" : "s"}, ${result.agentCalls} agent calls`;
  const open = result.openIssues.length;
  return open > 0 ? `${rounds} · ${open} issue(s) still open` : rounds;
}

/** Every check with its status word and evidence. Required checks are marked. */
export function TrustReport({ result, checks, view }: { result: RunResult; checks: CheckResult[]; view: PlanView }) {
  const checked = view === "reviewed" && result.outcome === "checked";
  const title = view === "first" ? "First draft checks" : checked ? "Checked by Devil’s Advocate" : OUTCOME_LABEL[result.outcome];
  return (
    <Card id="trust-title" title={title} tone={checked ? "pass" : view === "first" && !result.passedFirstReview ? "fail" : "plain"}>
      <ul className="flex flex-col gap-3">
        {checks.map((c) => (
          <li key={c.id} className="flex flex-col gap-1 border-b border-line/60 pb-3 last:border-0 last:pb-0">
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge status={c.status} />
              <span className="font-semibold">{c.label}</span>
              {c.required ? null : <span className="text-xs text-muted">(advisory)</span>}
            </span>
            <span className="num text-sm break-words text-muted">{c.evidence}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">{footer(result)}</p>
    </Card>
  );
}
