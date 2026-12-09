import { EventInputSchema, type EventInput } from "@/lib/schemas/input";

export type FormValues = { eventType: string; date: string; budget: string; guests: string };
export type FieldErrors = Partial<Record<keyof FormValues, string>>;

export const DEFAULT_VALUES: FormValues = { eventType: "College fest", date: "2027-02-20", budget: "50000", guests: "150" };

export const EVENT_TYPES = ["College fest", "Workshop", "Birthday party", "Wedding reception", "Office offsite", "Product launch"];

/** "50,000" or "₹50000" → 50000. Empty or junk → NaN so validation reports it. */
export function toNumber(text: string): number {
  const clean = text.replace(/[₹,\s]/g, "");
  return clean === "" ? Number.NaN : Number(clean);
}

/** Same Zod schema the server uses, so the form and the API agree on what is valid. */
export function validate(values: FormValues): { input: EventInput } | { errors: FieldErrors } {
  const parsed = EventInputSchema.safeParse({
    eventType: values.eventType,
    date: values.date,
    budget: toNumber(values.budget),
    guests: toNumber(values.guests),
  });
  if (parsed.success) return { input: parsed.data };
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof FormValues;
    errors[key] ??= issue.code === "invalid_type" ? "Enter a number" : issue.message;
  }
  return { errors };
}

/** Live "₹333 per guest" hint, or null while the inputs are not usable numbers. */
export function perGuest(values: FormValues): number | null {
  const budget = toNumber(values.budget);
  const guests = toNumber(values.guests);
  if (!Number.isFinite(budget) || !Number.isFinite(guests) || guests < 1 || budget <= 0) return null;
  return Math.floor(budget / guests);
}
