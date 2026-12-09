import type { CheckResult } from "@/lib/checks/types";
import type { Issue } from "@/lib/schemas/events";

/**
 * The number of problems in a review or hand-off: real issue records (failed code checks and
 * blocking AI issues), each counted once. The AI's own summary row is evidence, not an extra problem.
 */
export function problemCount(issues: Issue[]): number {
  return issues.length;
}

export function problemsText(issues: Issue[]): string {
  const n = problemCount(issues);
  return `${n} problem${n === 1 ? "" : "s"}`;
}

/**
 * Failed check rows to show beside the issue list. The AI summary row is dropped when its issues
 * are listed one by one, and kept when it is the only explanation (a fail with no named issue).
 */
export function evidenceRows(failed: CheckResult[], issues: Issue[]): CheckResult[] {
  const aiListed = issues.some((issue) => issue.source === "ai");
  return failed.filter((c) => c.id !== "ai-review" || !aiListed);
}
