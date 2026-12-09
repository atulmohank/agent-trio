import type { CheckResult } from "@/lib/checks/types";
import { AiReviewSchema, AssignmentSchema, RevisionSchema, type AiReview, type Assignment, type Revision } from "@/lib/schemas/agents";
import type { Issue } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import { ModelPlanSchema, type ModelPlan, type Section } from "@/lib/schemas/plan";
import type { ModelCaller } from "./model";
import { DEVILS_ADVOCATE_SYSTEM, reviewPrompt } from "./prompts/devils-advocate";
import { MASTERMIND_SYSTEM, mastermindPrompt } from "./prompts/mastermind";
import { WORKHORSE_SYSTEM, draftPrompt, revisionPrompt } from "./prompts/workhorse";

/** Mastermind: one call that assigns schedule, budget and checklist. */
export function assignWork(model: ModelCaller, input: EventInput, signal: AbortSignal): Promise<Assignment> {
  return model({
    agent: "mastermind",
    system: MASTERMIND_SYSTEM,
    prompt: mastermindPrompt(input),
    schema: AssignmentSchema,
    signal,
  });
}

/** Workhorse: one call that returns one structured plan covering all three sections. */
export function draftPlan(
  model: ModelCaller,
  input: EventInput,
  assignment: Assignment,
  signal: AbortSignal,
): Promise<ModelPlan> {
  return model({
    agent: "workhorse",
    system: WORKHORSE_SYSTEM,
    prompt: draftPrompt(input, assignment),
    schema: ModelPlanSchema,
    signal,
  });
}

type RevisionArgs = { plan: ModelPlan; sections: Section[]; issues: Issue[] };

/** Workhorse: revise only the sections Devil's Advocate sent back. */
export function revisePlan(
  model: ModelCaller,
  input: EventInput,
  args: RevisionArgs,
  signal: AbortSignal,
): Promise<Revision> {
  return model({
    agent: "workhorse",
    system: WORKHORSE_SYSTEM,
    prompt: revisionPrompt(input, args.plan, args.sections, args.issues),
    schema: RevisionSchema,
    signal,
  });
}

type ReviewArgs = { plan: ModelPlan; checks: CheckResult[]; open: Issue[] };

/** Devil's Advocate: the AI half of the review. The code half runs before this call. */
export function reviewWithAi(
  model: ModelCaller,
  input: EventInput,
  args: ReviewArgs,
  signal: AbortSignal,
): Promise<AiReview> {
  return model({
    agent: "devils-advocate",
    system: DEVILS_ADVOCATE_SYSTEM,
    prompt: reviewPrompt(input, args.plan, args.checks, args.open),
    schema: AiReviewSchema,
    signal,
  });
}
