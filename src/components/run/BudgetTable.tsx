import { formatINR } from "@/lib/format";
import type { Plan } from "@/lib/schemas/plan";

function lineDetail(item: Plan["budget"][number]): string {
  if (item.free) return `${item.quantity ?? "?"} ${item.unit} · free`;
  return `${item.quantity ?? "?"} × ${formatINR(item.unitPrice)}`;
}

/** Budget lines with quantity × unit price, and the total against the limit. */
export function BudgetTable({ plan, limit }: { plan: Plan; limit: number | null }) {
  const left = limit === null ? null : limit - plan.budgetTotal;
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
          <th scope="row" className="px-4 py-3 text-left">Total</th>
          <td className="px-2 py-3 text-right text-muted font-normal">
            {left === null ? "" : left >= 0 ? `${formatINR(left)} left` : `${formatINR(-left)} over`}
          </td>
          <td className="px-4 py-3 text-right">{formatINR(plan.budgetTotal)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
