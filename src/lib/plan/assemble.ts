import type { Revision } from "@/lib/schemas/agents";
import type {
  BudgetItem,
  ChecklistTask,
  ModelBudgetItem,
  ModelChecklistTask,
  ModelPlan,
  Plan,
  Section,
} from "@/lib/schemas/plan";

function toBudgetItem(item: ModelBudgetItem): BudgetItem {
  const lineTotal = item.quantity === null ? null : item.quantity * item.unitPrice;
  return { ...item, lineTotal };
}

/** Overdue preparation is flagged "Act today" but keeps its original due date. New tasks start unchecked. */
function toTask(task: ModelChecklistTask, today: string): ChecklistTask {
  return { ...task, done: false, actToday: task.dueDate < today };
}

/** Build the assembled draft. Line totals and the grand total are computed here, never taken from the model. */
export function assemblePlan(model: ModelPlan, version: number, today: string): Plan {
  const budget = model.budget.map(toBudgetItem);
  return {
    version,
    schedule: model.schedule,
    budget,
    checklist: model.checklist.map((task) => toTask(task, today)),
    budgetTotal: budget.reduce((sum, item) => sum + (item.lineTotal ?? 0), 0),
  };
}

/** Strip computed fields so the model sees exactly what it wrote. */
export function toModelPlan(plan: Plan): ModelPlan {
  return {
    schedule: plan.schedule,
    budget: plan.budget.map(({ name, category, quantity, unit, unitPrice, free }) => ({
      name,
      category,
      quantity,
      unit,
      unitPrice,
      free,
    })),
    checklist: plan.checklist.map(({ task, owner, dueDate, itemRef }) => ({ task, owner, dueDate, itemRef })),
  };
}

/**
 * Apply a Workhorse revision. Only the sections that were sent back are replaced;
 * anything else the model returned is ignored so passing sections can't drift.
 */
export function mergeRevision(previous: Plan, revision: Revision, sent: Section[], today: string): Plan {
  const base = toModelPlan(previous);
  const next: ModelPlan = { ...base };
  for (const section of sent) {
    const replacement = revision[section];
    if (replacement) Object.assign(next, { [section]: replacement });
  }
  return assemblePlan(next, previous.version + 1, today);
}
