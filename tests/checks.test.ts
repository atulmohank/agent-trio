import { describe, expect, it } from "vitest";
import { priceStability, validAmounts, withinBudget } from "@/lib/checks/budget";
import { sectionsComplete } from "@/lib/checks/completeness";
import { foodCoversGuests, quantitiesPresent, seatingCoversGuests } from "@/lib/checks/quantities";
import { noOverlaps, positiveDurations } from "@/lib/checks/schedule";
import { venuePresent } from "@/lib/checks/venue";
import type { CheckContext } from "@/lib/checks/types";
import { assemblePlan } from "@/lib/plan/assemble";
import type { ModelPlan } from "@/lib/schemas/plan";
import { BUDGET_V2, DRAFT_V1, line } from "./support/college-fest";

const ctx: CheckContext = { guests: 150, budgetLimit: 50_000, needsFood: true, needsSeating: true };
const plan = (model: Partial<ModelPlan>) => assemblePlan({ ...DRAFT_V1, ...model }, 1, "2027-01-01");

describe("budget limit", () => {
  it("passes when the total exactly equals the limit", () => {
    const result = withinBudget(plan({ budget: BUDGET_V2 }), ctx);
    expect(result.status).toBe("passed");
    expect(result.evidence).toBe("₹50,000 planned · ₹50,000 limit · ₹0 left");
  });

  it("fails with the overspend in the evidence", () => {
    const result = withinBudget(plan({}), ctx);
    expect(result.status).toBe("failed");
    expect(result.evidence).toBe("₹54,000 planned · ₹50,000 limit · ₹4,000 over");
  });

  it("fails one rupee over", () => {
    const budget = [...BUDGET_V2, line("Pen", "other", 1, 1)];
    expect(withinBudget(plan({ budget }), ctx).status).toBe("failed");
  });
});

describe("empty sections", () => {
  it("fails and names every empty section", () => {
    const result = sectionsComplete(plan({ schedule: [], checklist: [] }));
    expect(result.status).toBe("failed");
    expect(result.evidence).toBe("Empty section: schedule, checklist");
  });
});

describe("missing quantities", () => {
  const budget = [line("Venue & stage", "venue", 1, 13_000), line("Food", "food", null, 110)];

  it("fails the quantity check and names the line", () => {
    const result = quantitiesPresent(plan({ budget }));
    expect(result).toMatchObject({ status: "failed", evidence: "Missing quantity: Food" });
  });

  it("refuses to call an unknown total within budget", () => {
    expect(withinBudget(plan({ budget }), ctx).status).toBe("failed");
  });
});

describe("schedule", () => {
  it("allows adjacent slots", () => {
    const schedule = [
      { activity: "Talk", start: "10:00", end: "11:00" },
      { activity: "Lunch", start: "11:00", end: "12:00" },
    ];
    expect(noOverlaps(plan({ schedule })).status).toBe("passed");
  });

  it("fails overlapping slots with both activities in the evidence", () => {
    const schedule = [
      { activity: "Talk", start: "10:00", end: "11:15" },
      { activity: "Lunch", start: "11:00", end: "12:00" },
    ];
    const result = noOverlaps(plan({ schedule }));
    expect(result.status).toBe("failed");
    expect(result.evidence).toContain("Talk (until 11:15) overlaps Lunch (from 11:00)");
  });

  it("fails a zero-length slot", () => {
    const schedule = [{ activity: "Photo", start: "12:00", end: "12:00" }];
    expect(positiveDurations(plan({ schedule })).status).toBe("failed");
  });
});

describe("amounts", () => {
  it("accepts ₹0 for an item marked free or donated", () => {
    const budget = [...BUDGET_V2, line("Donated water", "food", 150, 0, true)];
    const result = validAmounts(plan({ budget }));
    expect(result).toMatchObject({ status: "passed", evidence: "7 lines priced, 1 free or donated" });
  });

  it("rejects ₹0 when the item is not marked free", () => {
    const budget = [...BUDGET_V2, line("Banner", "printing", 1, 0)];
    expect(validAmounts(plan({ budget })).status).toBe("failed");
  });
});

describe("guest coverage", () => {
  it("passes food with evidence in guest terms", () => {
    expect(foodCoversGuests(plan({}), ctx)).toMatchObject({ status: "passed", evidence: "150 plates for 150 guests" });
  });

  it("adds seating across lines and reports the shortfall", () => {
    const budget = [line("Chairs", "seating", 100, 30), line("Benches", "seating", 40, 50)];
    const result = seatingCoversGuests(plan({ budget }), ctx);
    expect(result).toMatchObject({ status: "failed", evidence: "140 seats for 150 guests · 10 short" });
  });
});

describe("price stability", () => {
  it("warns when a repair changes a price without explaining it", () => {
    const before = plan({});
    const after = plan({ budget: BUDGET_V2 });
    expect(priceStability(before, after, ["Trimmed decor"]).status).toBe("warning");
  });
});

describe("checklist", () => {
  it("flags overdue preparation as Act today, keeps the due date and starts unchecked", () => {
    const assembled = assemblePlan(DRAFT_V1, 1, "2027-02-01");
    const venue = assembled.checklist[0];
    expect(venue).toMatchObject({ dueDate: "2027-01-23", actToday: true, done: false });
    expect(assembled.checklist[1].actToday).toBe(false);
  });
});

describe("venue", () => {
  it("fails when the budget has no venue line (regression: live plan had none)", () => {
    const budget = BUDGET_V2.filter((item) => item.category !== "venue");
    const result = venuePresent(plan({ budget }));
    expect(result).toMatchObject({ status: "failed", required: true, evidence: "No venue line in the budget" });
  });

  it("passes a paid venue line, labelled Venue included (a budget line, not a booking)", () => {
    expect(venuePresent(plan({ budget: BUDGET_V2 }))).toMatchObject({ status: "passed", label: "Venue included" });
  });

  it("passes an explicitly free campus venue at ₹0 and asks to confirm it", () => {
    const budget = [{ ...line("College auditorium", "venue", 1, 0), free: true }, line("Food", "food", 150, 100)];
    const result = venuePresent(plan({ budget }));
    expect(result).toMatchObject({ status: "passed", evidence: "Campus venue assumed free · confirm availability" });
  });

  it("fails a ₹0 venue that is not marked free", () => {
    const budget = [line("Rooftop", "venue", 1, 0)];
    expect(venuePresent(plan({ budget })).status).toBe("failed");
  });
});
