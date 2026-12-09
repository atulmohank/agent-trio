import { problemsText } from "@/lib/client/issues";
import type { FeedItem } from "@/lib/client/run-state";
import { formatINR } from "@/lib/format";
import { BudgetTable } from "./BudgetTable";
import { FeedRow } from "./FeedRow";
import { ReviewCard } from "./ReviewCard";

type Draft = Extract<FeedItem, { kind: "draft" }>;
type Of<K extends FeedItem["kind"]> = Extract<FeedItem, { kind: K }>;

const DRAFT_TITLE: Record<Draft["draftKind"], string> = {
  first: "First draft submitted",
  revision: "Revision submitted",
  sample: "Loaded the labelled broken sample",
};

function DraftItem({ item, limit }: { item: Draft; limit: number | null }) {
  const { plan } = item;
  const title = `${DRAFT_TITLE[item.draftKind]} · ${plan.schedule.length} slots, ${plan.budget.length} budget lines, ${plan.checklist.length} tasks, ${formatINR(plan.budgetTotal)} total.`;
  return (
    <FeedRow agent={item.agent} at={item.at} title={title}>
      {item.changes.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm text-muted">
          {item.changes.map((c) => <li key={`${c.section}-${c.note}`}><span className="text-teal">{c.section}:</span> {c.note}</li>)}
        </ul>
      ) : null}
      {item.collapsed ? (
        <details className="text-sm text-muted">
          <summary className="w-fit cursor-pointer rounded-md hover:text-ink">Show draft {plan.version} budget</summary>
          <div className="mt-3"><BudgetTable plan={plan} limit={limit} /></div>
        </details>
      ) : (
        <BudgetTable plan={plan} limit={limit} />
      )}
    </FeedRow>
  );
}

function AssignedItem({ item }: { item: Of<"assigned"> }) {
  return (
    <FeedRow agent={item.agent} at={item.at} title={`Assigned the work. ${item.summary}`}>
      <ul className="flex flex-col gap-1.5 text-sm text-muted">
        {item.tasks.map((t) => <li key={t.section}><span className="font-semibold text-ink capitalize">{t.section} → Workhorse:</span> {t.instructions}</li>)}
      </ul>
    </FeedRow>
  );
}

function NoticeItem({ item }: { item: Of<"retry"> | Of<"fallback"> }) {
  const text = item.kind === "retry"
    ? `Gemini was busy. Waiting ${Math.round(item.waitMs / 1000)}s, then retry ${item.attempt}.`
    : `${item.from} was slow or busy. Switching to ${item.to}.`;
  return <FeedRow agent={item.agent} at={item.at} title={<span className="text-muted"><span aria-hidden="true">↻ </span>{text}</span>} />;
}

function FixedItem({ item }: { item: Of<"fixed"> }) {
  return (
    <FeedRow agent={item.agent} at={item.at} title={<span className="font-semibold text-teal"><span aria-hidden="true">✓ </span>Fixed after recheck</span>}>
      <ul className="flex flex-col gap-1 text-sm text-muted">{item.issues.map((i) => <li key={i.id}>{i.problem}</li>)}</ul>
    </FeedRow>
  );
}

export function FeedEntry({ item, limit }: { item: FeedItem; limit: number | null }) {
  switch (item.kind) {
    case "assigned": return <AssignedItem item={item} />;
    case "draft": return <DraftItem item={item} limit={limit} />;
    case "review": return <ReviewCard item={item} />;
    case "sent_back": return <FeedRow agent={item.agent} at={item.at} title={`Sent back to Workhorse: ${item.sections.join(", ")} · ${problemsText(item.issues)}.`} />;
    case "fixed": return <FixedItem item={item} />;
    case "retry":
    case "fallback": return <NoticeItem item={item} />;
  }
}
