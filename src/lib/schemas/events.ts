import type { CheckResult } from "@/lib/checks/types";
import type { Assignment } from "./agents";
import type { EventInput } from "./input";
import type { Plan, Section } from "./plan";

export type AgentName = "mastermind" | "workhorse" | "devils-advocate";

/** One problem Devil's Advocate wants fixed. Code issues come from failed checks; AI issues from its review. */
export type Issue = {
  id: string;
  section: Section;
  source: "code" | "ai";
  problem: string;
  fix: string;
};

export type ChangeNote = { section: Section; note: string };

export type Outcome = "checked" | "needs_decision" | "unresolved" | "incomplete";

export type Decision = { shortfall: number; choice: string };

export type RunResult = {
  outcome: Outcome;
  rounds: number;
  agentCalls: number;
  plan: Plan;
  checks: CheckResult[];
  openIssues: Issue[];
  firstDraft: Plan;
  firstDraftChecks: CheckResult[];
  passedFirstReview: boolean;
  decision: Decision | null;
  /** Why the run stopped early ("incomplete"), or why a finished run is not Checked when no open issue says so. */
  note: string | null;
};

/** Every event the live feed can show. Built only from what actually happened in the run. */
export type WorkflowEvent =
  | { type: "run_started"; input: EventInput; maxRounds: number; sample: string | null }
  | { type: "agent_started"; agent: AgentName; round: number; task: string }
  | { type: "assigned"; assignment: Assignment }
  | {
      type: "draft_submitted";
      round: number;
      kind: "first" | "revision" | "sample";
      plan: Plan;
      changes: ChangeNote[];
    }
  | {
      type: "review_finished";
      round: number;
      verdict: "pass" | "fail";
      checks: CheckResult[];
      issues: Issue[];
    }
  | { type: "sent_back"; round: number; sections: Section[]; issues: Issue[] }
  | { type: "fixed"; round: number; issues: Issue[] }
  | { type: "retry_wait"; agent: AgentName; attempt: number; waitMs: number }
  | { type: "model_fallback"; agent: AgentName; from: string; to: string }
  | { type: "complete"; result: RunResult }
  | { type: "failed"; reason: string; retryable: boolean };

export type TerminalEvent = Extract<WorkflowEvent, { type: "complete" | "failed" }>;

/** "complete" or "failed": every run emits exactly one, and the UI ignores anything after it. */
export function isTerminal(event: WorkflowEvent): event is TerminalEvent {
  return event.type === "complete" || event.type === "failed";
}
