import { z } from "zod";
import { ModelPlanSchema, SectionSchema } from "./plan";

/** Mastermind: breaks the job into the three sections and assigns them. It does not draft. */
export const AssignmentSchema = z.object({
  summary: z.string().trim().min(1),
  requirements: z.object({
    needsFood: z.boolean(),
    needsSeating: z.boolean(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  }),
  assignments: z
    .array(z.object({ section: SectionSchema, instructions: z.string().trim().min(1) }))
    .length(3),
});
export type Assignment = z.infer<typeof AssignmentSchema>;

/** Workhorse revision: only the sections it was sent back, plus a note per change. */
export const RevisionSchema = ModelPlanSchema.partial().extend({
  changes: z.array(z.object({ section: SectionSchema, note: z.string().trim().min(1) })).min(1),
});
export type Revision = z.infer<typeof RevisionSchema>;

/** Devil's Advocate opinion. Combined with the code checks, it can only make things stricter. */
export const AiReviewSchema = z.object({
  verdict: z.enum(["pass", "fail"]),
  issues: z.array(
    z.object({
      section: SectionSchema,
      problem: z.string().trim().min(1),
      fix: z.string().trim().min(1),
      blocking: z.boolean(),
    }),
  ),
  resolvedIssueIds: z.array(z.string()),
});
export type AiReview = z.infer<typeof AiReviewSchema>;
