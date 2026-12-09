import type { ReactNode } from "react";

type FieldProps = { id: string; label: string; hint?: string; error?: string; children: ReactNode };

/** Label above, control, then hint or the inline error (announced, linked by aria-describedby). */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="text-sm text-fail-ink" role="alert">
          <span aria-hidden="true">✕ </span>
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * ARIA for the control inside a Field. aria-describedby points at the message only when Field
 * renders one (a hint or an error), so it never references a missing element.
 */
export function describedBy(id: string, { hint, error }: { hint?: string; error?: string }) {
  return {
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error || hint ? `${id}-msg` : undefined,
  } as const;
}

export const INPUT_CLASS =
  "h-12 w-full min-w-0 rounded-xl border border-line bg-night px-4 text-base text-ink transition-colors hover:border-muted/60 focus-visible:border-gold aria-invalid:border-fail-ink";
