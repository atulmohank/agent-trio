import { z } from "zod";

/** The four inputs the organiser gives. Validated on the server before any agent runs. */
export const EventInputSchema = z.object({
  eventType: z.string().trim().min(2, "Event type is too short").max(60, "Event type is too long"),
  date: z.iso.date("Date must be YYYY-MM-DD"),
  budget: z
    .number()
    .int("Budget must be a whole number of rupees")
    .min(1_000, "Budget must be at least ₹1,000")
    .max(10_000_000, "Budget must be at most ₹1,00,00,000"),
  guests: z
    .number()
    .int("Guests must be a whole number")
    .min(1, "At least 1 guest")
    .max(5_000, "At most 5,000 guests"),
});

export type EventInput = z.infer<typeof EventInputSchema>;

/**
 * Body of POST /api/plan: either the organiser's inputs, or `sample: "broken-plan"` to run
 * the real review loop on the labelled broken sample (its own inputs are used).
 */
export const PlanRequestSchema = z
  .object({
    input: EventInputSchema.optional(),
    sample: z.literal("broken-plan").optional(),
  })
  .refine((body) => body.input !== undefined || body.sample !== undefined, {
    message: "Send the event details",
    path: ["input"],
  });

export type PlanRequest = z.infer<typeof PlanRequestSchema>;
