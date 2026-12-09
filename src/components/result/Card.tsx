import type { ReactNode } from "react";

/** Titled section box used by the four plan blocks. */
export function Card({ id, title, meta, tone = "plain", children }: { id: string; title: ReactNode; meta?: ReactNode; tone?: "plain" | "pass" | "fail"; children: ReactNode }) {
  const toneClass = { plain: "border-line bg-surface", pass: "border-pass-line bg-pass", fail: "border-fail-line bg-fail" }[tone];
  return (
    <section aria-labelledby={id} className={`flex flex-col gap-5 rounded-2xl border p-6 sm:p-7 ${toneClass}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 id={id} className="text-xl font-semibold">{title}</h2>
        {meta ? <span className="num text-sm text-muted">{meta}</span> : null}
      </div>
      {children}
    </section>
  );
}
