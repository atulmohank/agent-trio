import type { EventInput } from "@/lib/schemas/input";
import type { ModelPlan } from "@/lib/schemas/plan";

/**
 * "Try a broken plan": a labelled sample draft with two planted problems that only show up
 * one after the other. 100 guests but only 80 chairs, and only ₹400 left at ₹30 per chair.
 * Adding the 20 missing chairs costs ₹600, which pushes the plan ₹200 over budget.
 */
export const BROKEN_PLAN_LABEL = "Sample with a planted mistake: 100 guests, only 80 chairs, ₹400 left, chairs ₹30 each";

export const BROKEN_PLAN_INPUT: EventInput = {
  eventType: "College workshop",
  date: "2027-02-20",
  budget: 20_000,
  guests: 100,
};

export const BROKEN_PLAN_NEEDS = { needsFood: true, needsSeating: true };

const schedule: ModelPlan["schedule"] = [
  { activity: "Registration", start: "09:00", end: "09:30" },
  { activity: "Opening talk", start: "09:30", end: "10:30" },
  { activity: "Hands-on session 1", start: "10:30", end: "12:30" },
  { activity: "Lunch", start: "12:30", end: "13:30" },
  { activity: "Hands-on session 2", start: "13:30", end: "15:30" },
  { activity: "Wrap-up and certificates", start: "15:30", end: "16:00" },
];

const checklist: ModelPlan["checklist"] = [
  { task: "Book the seminar hall", owner: "Venue lead", dueDate: "2027-02-06", itemRef: "Seminar hall" },
  { task: "Confirm 100 lunch plates with the canteen", owner: "Catering lead", dueDate: "2027-02-13", itemRef: "Lunch" },
  { task: "Hire 80 chairs from the tent house", owner: "Logistics lead", dueDate: "2027-02-13", itemRef: "Chairs" },
  { task: "Print banner and name tags", owner: "Publicity lead", dueDate: "2027-02-16", itemRef: "Banner and name tags" },
];

/** The labelled starting draft: ₹19,600 of ₹20,000, but 20 chairs short. */
export const BROKEN_PLAN_DRAFT: ModelPlan = {
  schedule,
  budget: [
    { name: "Seminar hall", category: "venue", quantity: 1, unit: "day", unitPrice: 6_000, free: false },
    { name: "Lunch", category: "food", quantity: 100, unit: "plates", unitPrice: 100, free: false },
    { name: "Chairs", category: "seating", quantity: 80, unit: "chairs", unitPrice: 30, free: false },
    { name: "Banner and name tags", category: "printing", quantity: 1, unit: "set", unitPrice: 1_200, free: false },
  ],
  checklist,
};

/** The naive repair: 20 chairs added, nothing else adjusted. ₹20,200 — ₹200 over. */
export const BROKEN_PLAN_AFTER_CHAIRS: ModelPlan = {
  ...BROKEN_PLAN_DRAFT,
  budget: BROKEN_PLAN_DRAFT.budget.map((item) => (item.name === "Chairs" ? { ...item, quantity: 100 } : item)),
  checklist: checklist.map((task) =>
    task.itemRef === "Chairs" ? { ...task, task: "Hire 100 chairs from the tent house" } : task,
  ),
};
