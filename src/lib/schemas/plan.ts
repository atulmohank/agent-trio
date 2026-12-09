import { z } from "zod";

export const SECTIONS = ["schedule", "budget", "checklist"] as const;
export const SectionSchema = z.enum(SECTIONS);
export type Section = z.infer<typeof SectionSchema>;

const TimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Time must be HH:MM (24h)");

export const ScheduleItemSchema = z.object({
  activity: z.string().trim().min(1),
  start: TimeSchema,
  end: TimeSchema,
});

export const BUDGET_CATEGORIES = [
  "venue",
  "food",
  "seating",
  "sound",
  "decor",
  "printing",
  "transport",
  "contingency",
  "other",
] as const;

/** One budget line as the model writes it. Line totals are computed in code, never trusted. */
export const ModelBudgetItemSchema = z.object({
  name: z.string().trim().min(1),
  category: z.enum(BUDGET_CATEGORIES),
  /** The one structured quantity field, read by both the budget and the checklist. */
  quantity: z.number().int().nonnegative().nullable(),
  unit: z.string().trim().min(1),
  unitPrice: z.number().nonnegative(),
  free: z.boolean(),
});

export const ModelChecklistTaskSchema = z.object({
  task: z.string().trim().min(1),
  owner: z.string().trim().min(1),
  dueDate: z.iso.date(),
  /** Name of the budget item this task depends on, so it can show that item's quantity. */
  itemRef: z.string().nullable(),
});

export const ModelPlanSchema = z.object({
  schedule: z.array(ScheduleItemSchema),
  budget: z.array(ModelBudgetItemSchema),
  checklist: z.array(ModelChecklistTaskSchema),
});

export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
export type ModelBudgetItem = z.infer<typeof ModelBudgetItemSchema>;
export type ModelChecklistTask = z.infer<typeof ModelChecklistTaskSchema>;
export type ModelPlan = z.infer<typeof ModelPlanSchema>;

export type BudgetItem = ModelBudgetItem & { lineTotal: number | null };
export type ChecklistTask = ModelChecklistTask & { done: boolean; actToday: boolean };

/** The assembled draft: what the checks and the UI read. */
export type Plan = {
  version: number;
  schedule: ScheduleItem[];
  budget: BudgetItem[];
  checklist: ChecklistTask[];
  budgetTotal: number;
};
