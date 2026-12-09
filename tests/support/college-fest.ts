import type { AiReview, Assignment, Revision } from "@/lib/schemas/agents";
import type { EventInput } from "@/lib/schemas/input";
import type { ModelBudgetItem, ModelPlan } from "@/lib/schemas/plan";

export const COLLEGE_FEST: EventInput = { eventType: "College fest", date: "2027-02-20", budget: 50_000, guests: 150 };

export const ASSIGNMENT: Assignment = {
  summary: "One-day college fest for 150 guests on ₹50,000 (₹333 per guest).",
  requirements: { needsFood: true, needsSeating: false, startTime: "09:00", endTime: "20:00" },
  assignments: [
    { section: "schedule", instructions: "Plan 09:00–20:00 with registration, competitions, lunch and a cultural night." },
    { section: "budget", instructions: "Split ₹50,000 across venue, sound, food for 150, decor, printing and contingency." },
    { section: "checklist", instructions: "List bookings and preparation with owners and due dates before 20 Feb." },
  ],
};

export function line(name: string, category: ModelBudgetItem["category"], quantity: number | null, unitPrice: number, free = false): ModelBudgetItem {
  return { name, category, quantity, unit: category === "food" ? "plates" : "lot", unitPrice, free };
}

export const SCHEDULE: ModelPlan["schedule"] = [
  { activity: "Registration", start: "09:00", end: "10:00" },
  { activity: "Inauguration", start: "10:00", end: "11:00" },
  { activity: "Competitions", start: "11:00", end: "13:00" },
  { activity: "Lunch", start: "13:00", end: "14:00" },
  { activity: "Dance, music and drama", start: "14:00", end: "17:30" },
  { activity: "Prize distribution", start: "17:30", end: "18:30" },
  { activity: "Cultural night", start: "18:30", end: "20:00" },
];

export const CHECKLIST: ModelPlan["checklist"] = [
  { task: "Book auditorium and stage", owner: "Venue lead", dueDate: "2027-01-23", itemRef: "Venue & stage" },
  { task: "Confirm 150 lunch plates", owner: "Catering lead", dueDate: "2027-02-13", itemRef: "Food" },
  { task: "Brief volunteers", owner: "Volunteer lead", dueDate: "2027-02-18", itemRef: null },
];

/** First draft: ₹54,000 against a ₹50,000 limit. */
export const DRAFT_V1: ModelPlan = {
  schedule: SCHEDULE,
  budget: [
    line("Venue & stage", "venue", 1, 15_000),
    line("Sound & lights", "sound", 1, 12_000),
    line("Food", "food", 150, 120),
    line("Decor", "decor", 1, 5_000),
    line("Printing & publicity", "printing", 1, 4_000),
  ],
  checklist: CHECKLIST,
};

/** Repaired budget: exactly ₹50,000 with a contingency line. */
export const BUDGET_V2: ModelBudgetItem[] = [
  line("Venue & stage", "venue", 1, 13_000),
  line("Sound & lights", "sound", 1, 10_000),
  line("Food", "food", 150, 110),
  line("Decor", "decor", 1, 4_000),
  line("Printing & publicity", "printing", 1, 3_000),
  line("Contingency", "contingency", 1, 3_500),
];

export const REVISION_V2: Revision = {
  budget: BUDGET_V2,
  changes: [{ section: "budget", note: "Food at ₹110 per plate, Venue & stage, Sound & lights, Decor and Printing & publicity trimmed, contingency added." }],
};

export const AI_PASS: AiReview = { verdict: "pass", issues: [], resolvedIssueIds: [] };
