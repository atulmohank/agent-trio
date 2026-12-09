"use client";

import { useRef, useState, type FormEvent } from "react";
import { formatINR } from "@/lib/format";
import type { EventInput } from "@/lib/schemas/input";
import { describedBy, Field, INPUT_CLASS } from "./Field";
import { DEFAULT_VALUES, EVENT_TYPES, perGuest, validate, type FieldErrors, type FormValues } from "./form-state";
import { GuestStepper } from "./GuestStepper";

const HINT = { eventType: "Pick one or type your own", budget: "Total in rupees, including food and venue" };

type Props = { onSubmit: (input: EventInput) => void; onSample: () => void };

function useFormState() {
  const [values, setValues] = useState<FormValues>(DEFAULT_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const set = (key: keyof FormValues) => (value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };
  return { values, errors, setErrors, set };
}

export function PlanForm({ onSubmit, onSample }: Props) {
  const { values, errors, setErrors, set } = useFormState();
  const formRef = useRef<HTMLFormElement>(null);
  const allowance = perGuest(values);

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = validate(values);
    if ("input" in result) return onSubmit(result.input);
    setErrors(result.errors);
    const first = Object.keys(result.errors)[0];
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`#f-${first}`)?.focus());
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-labelledby="form-title" className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 sm:p-8">
      <h2 id="form-title" className="text-2xl font-semibold">Plan your event</h2>
      <Field id="f-eventType" label="Event type" hint={HINT.eventType} error={errors.eventType}>
        <input id="f-eventType" name="eventType" list="event-types" autoComplete="off" value={values.eventType} onChange={(e) => set("eventType")(e.target.value)} className={INPUT_CLASS} {...describedBy("f-eventType", { hint: HINT.eventType, error: errors.eventType })} />
      </Field>
      <datalist id="event-types">{EVENT_TYPES.map((t) => <option key={t} value={t} />)}</datalist>
      <Field id="f-date" label="Date" error={errors.date}>
        <input id="f-date" name="date" type="date" autoComplete="off" value={values.date} onChange={(e) => set("date")(e.target.value)} className={`${INPUT_CLASS} [color-scheme:dark]`} {...describedBy("f-date", { error: errors.date })} />
      </Field>
      <Field id="f-budget" label="Budget" hint={HINT.budget} error={errors.budget}>
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 grid place-items-center text-muted">₹</span>
          <input id="f-budget" name="budget" inputMode="numeric" autoComplete="off" value={values.budget} onChange={(e) => set("budget")(e.target.value)} className={`${INPUT_CLASS} num pl-9`} {...describedBy("f-budget", { hint: HINT.budget, error: errors.budget })} />
        </div>
      </Field>
      <GuestStepper value={values.guests} error={errors.guests} onChange={set("guests")} />
      <p className="flex items-baseline justify-between border-t border-line pt-4 text-sm text-muted" aria-live="polite">
        <span>Allowance per guest</span>
        <span className="num font-semibold text-ink">{allowance === null ? "—" : `${formatINR(allowance)} per guest`}</span>
      </p>
      <FormActions onSample={onSample} />
    </form>
  );
}

function FormActions({ onSample }: Pick<Props, "onSample">) {
  return (
    <div className="flex flex-col gap-3">
      <button type="submit" className="h-13 rounded-xl bg-gold px-6 py-3.5 text-base font-semibold text-night transition-[background-color,transform] hover:bg-[#f1c066] active:translate-y-px">
        Start planning
      </button>
      <p className="text-center text-sm text-muted">You’ll see each step as the agents work.</p>
      <button type="button" onClick={onSample} aria-describedby="broken-note" className="mt-2 h-12 rounded-xl border border-dashed border-coral/70 px-6 text-sm font-semibold text-coral transition-colors hover:border-coral hover:bg-coral/10 active:translate-y-px">
        Try a broken plan
      </button>
      <p id="broken-note" className="text-center text-xs text-pretty text-muted">Runs a labelled sample with a planted mistake through the real review loop.</p>
    </div>
  );
}
