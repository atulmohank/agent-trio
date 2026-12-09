import { BROKEN_PLAN_LABEL } from "@/lib/fixtures/broken-plan-label";

/** Marks the broken-plan demo on every screen, so it is never mistaken for a real event. */
export function SampleLabel() {
  return <p role="note" className="w-fit rounded-xl border border-dashed border-coral/70 px-5 py-3 text-sm text-pretty text-ink">{BROKEN_PLAN_LABEL}</p>;
}
