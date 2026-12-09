import { toMinutes } from "@/lib/format";
import type { Plan, ScheduleItem } from "@/lib/schemas/plan";
import { check, type CheckResult } from "./types";

const DURATIONS = { id: "positive-durations", label: "Every slot has a duration", section: "schedule", required: true } as const;
const OVERLAPS = { id: "no-overlaps", label: "No clashing times", section: "schedule", required: true } as const;

/** Each activity must end after it starts. */
export function positiveDurations(plan: Plan): CheckResult {
  const bad = plan.schedule.filter((slot) => toMinutes(slot.end) <= toMinutes(slot.start));
  if (bad.length > 0) {
    const list = bad.map((slot) => `${slot.activity} (${slot.start}–${slot.end})`).join("; ");
    return check(DURATIONS, "failed", `Ends before or when it starts: ${list}`);
  }
  return check(DURATIONS, "passed", `${plan.schedule.length} slots, all with positive duration`);
}

function findClashes(slots: ScheduleItem[]): string[] {
  const sorted = slots.toSorted((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const clashes: string[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const next = sorted[i];
    // Adjacent slots (prev ends exactly when next starts) are allowed.
    if (toMinutes(next.start) < toMinutes(prev.end)) {
      clashes.push(`${prev.activity} (until ${prev.end}) overlaps ${next.activity} (from ${next.start})`);
    }
  }
  return clashes;
}

/** No two activities may run at the same time. */
export function noOverlaps(plan: Plan): CheckResult {
  const clashes = findClashes(plan.schedule);
  if (clashes.length > 0) return check(OVERLAPS, "failed", clashes.join("; "));
  if (plan.schedule.length === 0) return check(OVERLAPS, "passed", "No slots to compare");
  const sorted = plan.schedule.toSorted((a, b) => toMinutes(a.start) - toMinutes(b.start));
  const span = `${sorted[0].start}–${sorted.at(-1)?.end ?? sorted[0].end}`;
  return check(OVERLAPS, "passed", `${plan.schedule.length} slots, ${span}, no overlaps`);
}
