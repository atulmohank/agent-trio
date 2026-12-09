import { STATUS_LABEL, type CheckStatus } from "@/lib/checks/types";

const STYLE: Record<CheckStatus, { box: string; icon: string }> = {
  passed: { box: "border-pass-line bg-pass text-teal", icon: "✓" },
  failed: { box: "border-fail-line bg-fail text-fail-ink", icon: "✕" },
  warning: { box: "border-warn-line bg-warn text-gold", icon: "!" },
  pending: { box: "border-line bg-raised text-muted", icon: "…" },
};

/** Every status carries its word, never colour alone. */
export function StatusBadge({ status }: { status: CheckStatus }) {
  const style = STYLE[status];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${style.box}`}>
      <span aria-hidden="true">{style.icon}</span>
      {STATUS_LABEL[status]}
    </span>
  );
}
