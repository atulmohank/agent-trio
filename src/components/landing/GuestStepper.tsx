import { MAX_GUESTS } from "@/lib/schemas/input";
import { toNumber } from "./form-state";
import { Field, INPUT_CLASS } from "./Field";

type Props = { value: string; error?: string; onChange: (value: string) => void };

const STEP_BUTTON = "grid size-12 shrink-0 place-items-center rounded-xl border border-line text-xl text-ink transition-colors hover:border-gold hover:text-gold active:translate-y-px";

/** Number of guests with −/+ buttons that step by 10; the field also takes typing. */
export function GuestStepper({ value, error, onChange }: Props) {
  const step = (delta: number) => {
    const current = toNumber(value);
    const base = Number.isFinite(current) ? current : 0;
    onChange(String(Math.min(MAX_GUESTS, Math.max(1, base + delta))));
  };
  return (
    <Field id="f-guests" label="Number of guests" error={error}>
      <div className="flex gap-2">
        <button type="button" onClick={() => step(-10)} className={STEP_BUTTON} aria-label="10 fewer guests">−</button>
        <input id="f-guests" name="guests" inputMode="numeric" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} className={`${INPUT_CLASS} num text-center`} aria-invalid={error ? true : undefined} aria-describedby="f-guests-msg" />
        <button type="button" onClick={() => step(10)} className={STEP_BUTTON} aria-label="10 more guests">+</button>
      </div>
    </Field>
  );
}
