import type { ModelCaller } from "@/lib/agents/model";
import type { CheckResult } from "@/lib/checks/types";
import type { AiReview } from "@/lib/schemas/agents";
import type { Issue, WorkflowEvent } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import type { Plan } from "@/lib/schemas/plan";
import type { Deadline } from "./deadline";

export const MAX_ROUNDS = 3;
/** 1 Mastermind + up to 3 Workhorse/Devil's Advocate pairs. */
export const MAX_AGENT_CALLS = 7;

export type RunOptions = {
  input: EventInput;
  model: ModelCaller;
  emit: (event: WorkflowEvent) => void;
  deadline: Deadline;
  /** YYYY-MM-DD in IST, used for "Act today". */
  today: string;
  sample?: "broken-plan";
};

/** Mutable state of one run. Created per request, never shared between requests. */
export type RunState = {
  needs: { needsFood: boolean; needsSeating: boolean };
  current: Plan | null;
  previous: Plan | null;
  firstDraft: Plan | null;
  firstChecks: CheckResult[];
  changeNotes: string[];
  checks: CheckResult[];
  lastReview: AiReview | null;
  openIssues: Issue[];
  round: number;
  passed: boolean;
  passedFirstReview: boolean;
  calls: number;
};

/** Fresh state for one request: no draft yet, nothing passed, zero calls counted. */
export function initState(): RunState {
  return {
    needs: { needsFood: true, needsSeating: true },
    current: null,
    previous: null,
    firstDraft: null,
    firstChecks: [],
    changeNotes: [],
    checks: [],
    lastReview: null,
    openIssues: [],
    round: 0,
    passed: false,
    passedFirstReview: false,
    calls: 0,
  };
}
