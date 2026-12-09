import { totalText } from "@/lib/plan/budget-status";
import type { AgentName } from "@/lib/schemas/events";
import { problemCount, problemsText } from "./issues";
import { OUTCOME_LABEL } from "./summary";
import type { FeedItem, RunState } from "./run-state";

const NAME: Record<AgentName, string> = { mastermind: "Mastermind", workhorse: "Workhorse", "devils-advocate": "Devil’s Advocate" };

function describeReview(item: Extract<FeedItem, { kind: "review" }>): string {
  if (item.verdict === "pass") return `Round ${item.round} review passed.`;
  const evidence = item.failed.map((c) => c.evidence).join("; ");
  if (problemCount(item.issues) === 0) return `Round ${item.round} review did not pass: ${evidence}.`;
  return `Round ${item.round} review found ${problemsText(item.issues)}: ${evidence}.`;
}

function describeItem(item: FeedItem): string {
  switch (item.kind) {
    case "assigned": return "Mastermind assigned the work.";
    case "draft": return `${item.draftKind === "revision" ? "Revision" : "Draft"} submitted, ${totalText(item.plan)}.`;
    case "review": return describeReview(item);
    case "sent_back": return `Sent back to Workhorse: ${item.sections.join(", ")}.`;
    case "fixed": return `Devil’s Advocate marked ${item.issues.length} issue(s) fixed.`;
    case "retry": return `Gemini busy, retrying ${NAME[item.agent]}.`;
    case "fallback": return `Switched to ${item.to}.`;
  }
}

/** One short sentence for the screen-reader status region: the newest thing that happened. */
export function announce(state: RunState): string {
  if (state.status === "complete") return state.result ? `Planning finished: ${OUTCOME_LABEL[state.result.outcome]}.` : "Planning finished.";
  // A stopped run is announced once, by RunProblem's alert; the polite region stays quiet.
  if (state.status === "failed" || state.status === "interrupted") return "";
  const last = state.feed.at(-1);
  if (state.active) return `${last ? `${describeItem(last)} ` : ""}${NAME[state.active.agent]} is working.`;
  return last ? describeItem(last) : "Starting the agents…";
}

/** "Sat, 20 Feb 2027" from YYYY-MM-DD, without timezone drift. */
export function formatEventDate(date: string): string {
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** Ends a message with a full stop unless it already ends a sentence. */
export function asSentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}
