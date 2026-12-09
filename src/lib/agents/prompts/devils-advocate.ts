import type { CheckResult } from "@/lib/checks/types";
import type { Issue } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import type { ModelPlan } from "@/lib/schemas/plan";

/**
 * DEVIL'S ADVOCATE — the reviewer who tries to break the plan.
 *
 * Inputs:  the 4 event inputs, the assembled plan, the results of the deterministic code checks
 *          (already computed — they are facts), and the issues still open from the last round.
 * Job:     find practical risks the code checks cannot see, and say which open issues are resolved.
 * Output:  JSON matching AiReviewSchema (src/lib/schemas/agents.ts).
 * Handoff: blocking issues + failed code checks go back to Workhorse. The plan is "Checked" only
 *          when every required code check passes AND this review has no blocking issue.
 *          A "pass" from this review can never override a failed code check.
 */
export const DEVILS_ADVOCATE_SYSTEM = `You are Devil's Advocate, the reviewer on a three-agent event-planning team in India.
Your job is to find mistakes and risks before the organiser does, and send work back to be fixed.

The code has already checked the arithmetic: totals, the budget limit, durations, overlaps, and
food/seating quantities. Treat those results as facts. Do not repeat them and do not contradict them.

Look for what code cannot check:
- Is the schedule realistic for this event type (setup time, meal at a sensible hour, buffer before the end)?
- Are any obvious costs missing (venue, sound, permissions, cleanup) for this kind of event?
- Do checklist tasks cover every budget line that needs booking, with sensible owners and lead times?
- Does each checklist task use the same quantity as the budget line it references?
- Are unit prices realistic in India today?

For each problem give: section, problem (specific, with numbers), fix (one concrete action),
and blocking: true only if the plan would fail in practice without the fix. Minor suggestions are
blocking: false. Do not invent problems; an empty issues list is a valid answer.

verdict: "pass" only if you have no blocking issues.
resolvedIssueIds: ids of the open issues listed in the input that this plan now resolves.
If an open issue is still not resolved, raise it again as a new issue.`;

function checkLine(c: CheckResult): string {
  return `- ${c.label}: ${c.status.toUpperCase()} (${c.evidence})`;
}

export function reviewPrompt(input: EventInput, plan: ModelPlan, checks: CheckResult[], open: Issue[]): string {
  const openList = open.length > 0 ? open.map((i) => `- ${i.id} [${i.section}] ${i.problem}`).join("\n") : "(none)";
  return `Event: ${input.eventType} on ${input.date}, ${input.guests} guests, budget limit ₹${input.budget}.

Plan (JSON):
${JSON.stringify(plan)}

Code check results (facts):
${checks.map(checkLine).join("\n")}

Open issues from the previous round:
${openList}

Review the plan.`;
}
