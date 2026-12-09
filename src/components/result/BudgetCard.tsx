import { formatINR } from "@/lib/format";
import { assessBudget, KNOWN_SUBTOTAL, PENDING_TOTAL, type BudgetAssessment } from "@/lib/plan/budget-status";
import type { Plan } from "@/lib/schemas/plan";
import { Card } from "./Card";

const SWATCH = ["bg-gold", "bg-teal", "bg-coral", "bg-[#ff8a5c]", "bg-[#8fb8ff]", "bg-[#f5d48a]", "bg-[#7fd6a0]", "bg-[#d9a88a]", "bg-muted"];

function TotalLine({ budget }: { budget: BudgetAssessment }) {
  if (budget.status === "pending") {
    return (
      <p className="num flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 font-semibold">
        <span>{KNOWN_SUBTOTAL} {formatINR(budget.knownSubtotal)} of {formatINR(budget.limit)}</span>
        <span className="text-gold"><span aria-hidden="true">… </span>{PENDING_TOTAL}</span>
      </p>
    );
  }
  const within = budget.status === "within";
  return (
    <p className="num flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 font-semibold">
      <span>Total {formatINR(budget.total)} of {formatINR(budget.limit)}</span>
      <span className={within ? "text-teal" : "text-fail-ink"}>
        <span aria-hidden="true">{within ? "✓ " : "✕ "}</span>{within ? `Within budget · ${formatINR(budget.left)} left` : `${formatINR(budget.over)} over`}
      </span>
    </p>
  );
}

export function BudgetCard({ plan, limit }: { plan: Plan; limit: number }) {
  const total = Math.max(plan.budgetTotal, 1);
  return (
    <Card id="budget-title" title="Budget split" meta={`${plan.budget.length} lines`}>
      <div aria-hidden="true" className="flex h-3 overflow-hidden rounded-full bg-raised">
        {plan.budget.map((item, i) => <span key={item.name} className={SWATCH[i % SWATCH.length]} style={{ width: `${((item.lineTotal ?? 0) / total) * 100}%` }} />)}
      </div>
      <ul className="num flex flex-col gap-2.5 text-sm">
        {plan.budget.map((item, i) => (
          <li key={item.name} className="flex items-center gap-3">
            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${SWATCH[i % SWATCH.length]}`} />
            <span className="min-w-0 flex-1 break-words">{item.name} <span className="text-muted">({item.free ? "free" : `${item.quantity ?? "?"} × ${formatINR(item.unitPrice)}`})</span></span>
            <span>{item.lineTotal === null ? "—" : formatINR(item.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <TotalLine budget={assessBudget(plan, limit)} />
    </Card>
  );
}
