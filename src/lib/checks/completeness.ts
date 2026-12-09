import type { Plan } from "@/lib/schemas/plan";
import { SECTIONS } from "@/lib/schemas/plan";
import { check, type CheckResult } from "./types";

const BASE = { id: "sections-complete", label: "All sections filled", section: "budget", required: true } as const;

/** Schedule, budget and checklist must each have at least one entry. */
export function sectionsComplete(plan: Plan): CheckResult {
  const empty = SECTIONS.filter((section) => plan[section].length === 0);
  if (empty.length > 0) {
    return check(BASE, "failed", `Empty section: ${empty.join(", ")}`);
  }
  const counts = `${plan.schedule.length} slots, ${plan.budget.length} budget lines, ${plan.checklist.length} tasks`;
  return check(BASE, "passed", counts);
}
