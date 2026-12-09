import { evidenceRows, problemCount, problemsText } from "@/lib/client/issues";
import type { FeedItem } from "@/lib/client/run-state";
import { FeedRow } from "./FeedRow";

type Review = Extract<FeedItem, { kind: "review" }>;

function FailCard({ item }: { item: Review }) {
  const ai = item.issues.filter((i) => i.source === "ai");
  return (
    <div className="flex max-w-2xl flex-col gap-4 rounded-2xl border border-fail-line bg-fail p-5">
      <p className="flex items-center gap-2 text-sm font-bold tracking-wide text-fail-ink">
        <span aria-hidden="true">⚠</span> FAIL · round {item.round}
      </p>
      {evidenceRows(item.failed, item.issues).map((c) => (
        <div key={c.id} className="flex flex-col gap-1">
          <p className="font-semibold text-ink">{c.label}</p>
          <p className="num rounded-lg border border-fail-line bg-night/40 px-3 py-2 text-sm text-fail-ink">{c.evidence}</p>
        </div>
      ))}
      {ai.length > 0 ? (
        <ul className="flex flex-col gap-2 text-sm">
          {ai.map((i) => <li key={i.id}><span className="text-ink">{i.problem}</span> <span className="text-muted">Fix: {i.fix}</span></li>)}
        </ul>
      ) : null}
    </div>
  );
}

/** Devil's Advocate's verdict for one round. A fail shows the failing checks with their evidence. */
export function ReviewCard({ item }: { item: Review }) {
  if (item.verdict === "pass") {
    return <FeedRow agent={item.agent} at={item.at} title={<span className="font-semibold text-teal"><span aria-hidden="true">✓ </span>Round {item.round} review passed. Every required check is green.</span>} />;
  }
  const title = problemCount(item.issues) > 0 ? `Found ${problemsText(item.issues)}.` : "Review did not pass.";
  return (
    <FeedRow agent={item.agent} at={item.at} title={title}>
      <FailCard item={item} />
    </FeedRow>
  );
}
