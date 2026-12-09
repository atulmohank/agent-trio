import type { Plan } from "@/lib/schemas/plan";
import { check, type CheckResult } from "./types";

const VENUE = { id: "venue-present", label: "Venue included", section: "budget", required: true } as const;

/** Names that mean the organisers' own campus space, usually free to book. */
const CAMPUS = /campus|college|school|university|auditorium|seminar hall|quad|ground/i;

/**
 * Every event needs somewhere to happen. A venue line must exist; it may be ₹0 only when it is
 * explicitly marked free (validAmounts enforces that). A free campus space is flagged for confirmation.
 */
export function venuePresent(plan: Plan): CheckResult {
  const lines = plan.budget.filter((item) => item.category === "venue");
  if (lines.length === 0) return check(VENUE, "failed", "No venue line in the budget");
  const paid = lines.find((item) => (item.lineTotal ?? 0) > 0);
  if (paid) return check(VENUE, "passed", `${paid.name} · ${paid.quantity ?? "?"} ${paid.unit}`);
  const free = lines.find((item) => item.free);
  if (!free) return check(VENUE, "failed", `${lines[0].name}: ₹0 but not marked free`);
  if (CAMPUS.test(free.name)) return check(VENUE, "passed", "Campus venue assumed free · confirm availability");
  return check(VENUE, "passed", `${free.name} · free or donated`);
}
