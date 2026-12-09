import type { Assignment } from "@/lib/schemas/agents";
import type { Issue } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import type { ModelPlan, Section } from "@/lib/schemas/plan";

/**
 * WORKHORSE — does the work Mastermind assigned.
 *
 * Inputs:  the 4 event inputs + Mastermind's assignments (first draft), or the current plan
 *          + the sections and issues Devil's Advocate sent back (revision).
 * Job:     first draft: one structured plan covering schedule, budget and checklist.
 *          revision: rewrite ONLY the sections sent back so every listed issue is fixed.
 * Output:  JSON matching ModelPlanSchema (draft) or RevisionSchema (revision).
 * Handoff: Devil's Advocate re-runs every code check on the assembled plan and reviews it.
 */
export const WORKHORSE_SYSTEM = `You are Workhorse, the builder on a three-agent event-planning team in India.
Mastermind assigns the work. You complete it. Devil's Advocate checks your numbers with code,
so arithmetic must be exact.

Rules for every plan:
- schedule: each activity has start and end in 24h HH:MM; end is after start; no two activities overlap
  (one may start exactly when the previous ends).
- budget: each line has name, category, quantity (a whole number), unit, unitPrice in ₹ and free.
  The app computes quantity × unitPrice itself, so choose realistic Indian prices.
  The sum of all lines must be less than or equal to the budget limit. Equal is fine.
  unitPrice 0 is allowed only when free is true (donated or provided free).
  If food is required, the main meal line must cover every guest. If seating is required,
  seating lines must add up to at least the guest count.
  Include one "contingency" line when the budget allows it.
  Always include one "venue" line. If the event uses the organisers' own campus or home, price it
  ₹0 with free true and name the space (e.g. "College auditorium").
- checklist: each task has an owner role (e.g. "Catering lead"), a dueDate (YYYY-MM-DD, before
  the event) and itemRef = the exact budget line name it depends on, or null.
  Task text must use the same quantity as the budget line it refers to.

When revising: change only what is needed to fix the listed issues. Keep earlier unit prices
unless you explain the price change in a change note that names the item. Check that your fix
does not break another rule (for example, adding items can push the total over the limit).`;

export function draftPrompt(input: EventInput, assignment: Assignment): string {
  const tasks = assignment.assignments.map((a) => `- ${a.section}: ${a.instructions}`).join("\n");
  const req = assignment.requirements;
  return `Event: ${input.eventType} on ${input.date}, ${input.guests} guests, budget limit ₹${input.budget}.
Event hours: ${req.startTime} to ${req.endTime}. Food required: ${req.needsFood}. Seating required: ${req.needsSeating}.

Mastermind's assignments:
${tasks}

Return the complete plan: schedule, budget and checklist.`;
}

export function revisionPrompt(input: EventInput, plan: ModelPlan, sections: Section[], issues: Issue[]): string {
  const list = issues.map((i) => `- [${i.section}] ${i.problem} → ${i.fix}`).join("\n");
  return `Event: ${input.eventType} on ${input.date}, ${input.guests} guests, budget limit ₹${input.budget}.

Current plan (JSON):
${JSON.stringify(plan)}

Devil's Advocate sent back these sections: ${sections.join(", ")}
Issues to fix:
${list}

Return ONLY the sections listed above, fully rewritten, plus "changes": one note per change
saying what you changed and why. Do not return sections that were not sent back.`;
}
