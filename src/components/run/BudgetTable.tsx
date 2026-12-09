import { formatINR } from "@/lib/format";
import { assessBudget, hasPendingQuantity, KNOWN_SUBTOTAL, PENDING_TOTAL } from "@/lib/plan/budget-status";
import type { Plan } from "@/lib/schemas/plan";

function lineDetail(item: Plan["budget"][number]): string {
  if (item.free) return `${item.quantity ?? "?"} ${item.unit} · free`;
  return `${item.quantity ?? "?"} × ${formatINR(item.unitPrice)}`;
}

/** "₹400 left", "₹200 over", or the pending note when a quantity is missing. Empty without a limit. */
function totalNote(plan: Plan, limit: number | null): string {
  if (limit === null) return hasPendingQuantity(plan) ? PENDING_TOTAL : "";
  const budget = assessBudget(plan, limit);
  if (budget.status === "pending") return PENDING_TOTAL;
  return budget.status === "over" ? `${formatINR(budget.over)} over` : `${formatINR(budget.left)} left`;
}

/** Budget lines with quantity × unit price, and the total against the limit. */
export function BudgetTable({ plan, limit }: { plan: Plan; limit: number | null }) {
  const pending = hasPendingQuantity(plan);
  return (
    <table className="num w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface text-sm">
      <caption className="sr-only">Budget lines, draft {plan.version}</caption>
      <tbody>
        {plan.budget.map((item) => (
          <tr key={item.name} className="border-b border-line">
            <th scope="row" className="px-4 py-2.5 text-left font-normal text-ink">{item.name}</th>
            <td className="px-2 py-2.5 text-right text-muted">{lineDetail(item)}</td>
            <td className="px-4 py-2.5 text-right">{item.lineTotal === null ? "—" : formatINR(item.lineTotal)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="bg-raised font-semibold">
          <th scope="row" className="px-4 py-3 text-left">{pending ? KNOWN_SUBTOTAL : "Total"}</th>
          <td className="px-2 py-3 text-right text-muted font-normal">
            {totalNote(plan, limit)}
          </td>
          <td className="px-4 py-3 text-right">{formatINR(plan.budgetTotal)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
