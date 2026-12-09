import type { CheckResult } from "@/lib/checks/types";
import type { AgentName, ChangeNote, Issue, RunResult, WorkflowEvent } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import type { Plan, Section } from "@/lib/schemas/plan";

/** One row of the live feed. Every row comes from a real workflow event. */
export type FeedItem = { id: number; at: number; agent: AgentName } & (
  | { kind: "assigned"; summary: string; tasks: { section: Section; instructions: string }[] }
  | { kind: "draft"; round: number; draftKind: "first" | "revision" | "sample"; plan: Plan; changes: ChangeNote[]; collapsed: boolean }
  | { kind: "review"; round: number; verdict: "pass" | "fail"; failed: CheckResult[]; issues: Issue[] }
  | { kind: "sent_back"; round: number; sections: Section[]; issues: Issue[] }
  | { kind: "fixed"; round: number; issues: Issue[] }
  | { kind: "retry"; attempt: number; waitMs: number }
  | { kind: "fallback"; from: string; to: string }
);

type RunStatus = "running" | "complete" | "failed" | "interrupted";

export type RunState = {
  status: RunStatus;
  input: EventInput | null;
  sample: string | null;
  maxRounds: number;
  round: number;
  feed: FeedItem[];
  /** The agent working right now and what it is doing. */
  active: { agent: AgentName; task: string } | null;
  /** Agents that have finished at least one turn. */
  done: AgentName[];
  result: RunResult | null;
  failure: string | null;
};

export type RunAction =
  | { type: "event"; event: WorkflowEvent; at: number }
  | { type: "interrupted" }
  | { type: "error"; message: string };

export const INITIAL_RUN: RunState = {
  status: "running",
  input: null,
  sample: null,
  maxRounds: 3,
  round: 0,
  feed: [],
  active: null,
  done: [],
  result: null,
  failure: null,
};

type FeedBody = FeedItem extends infer T ? (T extends FeedItem ? Omit<T, "id" | "at"> : never) : never;

function addItem(state: RunState, at: number, body: FeedBody): RunState {
  const item = { ...body, id: state.feed.length + 1, at } as FeedItem;
  return { ...state, feed: [...state.feed, item] };
}

function finishTurn(state: RunState, agent: AgentName): RunState {
  const done = state.done.includes(agent) ? state.done : [...state.done, agent];
  return { ...state, active: null, done };
}

/** A revision replaces the earlier breakdown: collapse older drafts so the feed stays short. */
function collapseDrafts(state: RunState): RunState {
  return { ...state, feed: state.feed.map((item) => (item.kind === "draft" ? { ...item, collapsed: true } : item)) };
}

function onDraft(state: RunState, event: Extract<WorkflowEvent, { type: "draft_submitted" }>, at: number): RunState {
  const base = event.kind === "revision" ? collapseDrafts(state) : state;
  const { plan, changes, round, kind } = event;
  const agent = kind === "sample" ? "mastermind" : "workhorse";
  return finishTurn(addItem(base, at, { kind: "draft", agent, round, draftKind: kind, plan, changes, collapsed: false }), "workhorse");
}

function onReview(state: RunState, event: Extract<WorkflowEvent, { type: "review_finished" }>, at: number): RunState {
  const failed = event.checks.filter((c) => c.required && c.status === "failed");
  const body = { kind: "review", agent: "devils-advocate", round: event.round, verdict: event.verdict, failed, issues: event.issues } as const;
  return finishTurn(addItem(state, at, body), "devils-advocate");
}

function onEvent(state: RunState, event: WorkflowEvent, at: number): RunState {
  switch (event.type) {
    case "run_started":
      return { ...state, input: event.input, sample: event.sample, maxRounds: event.maxRounds };
    case "agent_started":
      return { ...state, active: { agent: event.agent, task: event.task }, round: Math.max(state.round, event.round) };
    case "assigned":
      return finishTurn(addItem(state, at, { kind: "assigned", agent: "mastermind", summary: event.assignment.summary, tasks: event.assignment.assignments }), "mastermind");
    case "draft_submitted":
      return onDraft(state, event, at);
    case "review_finished":
      return onReview(state, event, at);
    case "sent_back":
      return addItem(state, at, { kind: "sent_back", agent: "devils-advocate", round: event.round, sections: event.sections, issues: event.issues });
    case "fixed":
      return addItem(state, at, { kind: "fixed", agent: "devils-advocate", round: event.round, issues: event.issues });
    case "retry_wait":
      return addItem(state, at, { kind: "retry", agent: event.agent, attempt: event.attempt, waitMs: event.waitMs });
    case "model_fallback":
      return addItem(state, at, { kind: "fallback", agent: event.agent, from: event.from, to: event.to });
    case "complete":
      return { ...state, status: "complete", active: null, result: event.result };
    case "failed":
      return { ...state, status: "failed", active: null, failure: event.reason };
  }
}

/** Pure reducer for one run. Events after the terminal one are ignored. */
export function runReducer(state: RunState, action: RunAction): RunState {
  if (state.status !== "running") return state;
  if (action.type === "interrupted") return { ...state, status: "interrupted", active: null };
  if (action.type === "error") return { ...state, status: "failed", active: null, failure: action.message };
  return onEvent(state, action.event, action.at);
}
