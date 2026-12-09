export type PlanView = "first" | "reviewed";

const OPTIONS: { value: PlanView; label: string }[] = [
  { value: "first", label: "First draft" },
  { value: "reviewed", label: "Reviewed plan" },
];

/** Two native buttons with aria-pressed: Tab to reach, Enter or Space to switch. */
export function ViewToggle({ view, onChange }: { view: PlanView; onChange: (v: PlanView) => void }) {
  return (
    <div role="group" aria-label="Which version to show" className="flex w-fit rounded-full border border-line bg-surface p-1">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={view === o.value}
          onClick={() => onChange(o.value)}
          className="rounded-full px-5 py-2.5 text-sm font-semibold text-muted transition-colors hover:text-ink aria-pressed:bg-gold aria-pressed:text-night"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
