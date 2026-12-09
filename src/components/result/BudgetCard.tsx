import { formatINR } from "@/lib/format";
import type { Plan } from "@/lib/schemas/plan";
import { Card } from "./Card";

const SWATCH = ["bg-gold", "bg-teal", "bg-coral", "bg-[#ff8a5c]", "bg-[#8fb8ff]", "bg-[#f5d48a]", "bg-[#7fd6a0]", "bg-[#d9a88a]", "bg-muted"];

export function BudgetCard({ plan, limit }: { plan: Plan; limit: number }) {
  const total = Math.max(plan.budgetTotal, 1);
  const within = plan.budgetTotal <= limit;
  const diff = Math.abs(limit - plan.budgetTotal);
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
      <p className="num flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 font-semibold">
        <span>Total {formatINR(plan.budgetTotal)} of {formatINR(limit)}</span>
        <span className={within ? "text-teal" : "text-fail-ink"}>
          <span aria-hidden="true">{within ? "✓ " : "✕ "}</span>{within ? `Within budget · ${formatINR(diff)} left` : `${formatINR(diff)} over`}
        </span>
      </p>
    </Card>
  );
}
