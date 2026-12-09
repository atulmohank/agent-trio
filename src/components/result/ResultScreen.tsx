"use client";

import { useEffect, useRef, useState } from "react";
import { formatEventDate } from "@/lib/client/announce";
import { changeDetails, OUTCOME_LABEL, reviewHeadline } from "@/lib/client/summary";
import { formatINR } from "@/lib/format";
import type { RunResult } from "@/lib/schemas/events";
import type { EventInput } from "@/lib/schemas/input";
import { SampleLabel } from "../ui/SampleLabel";
import { BudgetCard } from "./BudgetCard";
import { ChecklistCard } from "./ChecklistCard";
import { ScheduleCard } from "./ScheduleCard";
import { TrustReport } from "./TrustReport";
import { ViewToggle, type PlanView } from "./ViewToggle";

type Props = { input: EventInput; result: RunResult; sample: boolean; onShowFeed: () => void; onNew: () => void };

function Notes({ result, view }: { result: RunResult; view: PlanView }) {
  const details = view === "first" ? changeDetails(result.firstDraft, result.plan) : [];
  return (
    <>
      {result.note ? <p role="note" className="rounded-xl border border-warn-line bg-warn px-5 py-4 text-ink">{result.note}</p> : null}
      {result.decision ? (
        <p role="note" className="rounded-xl border border-warn-line bg-warn px-5 py-4 text-ink">
          <strong className="text-gold">Needs organizer decision:</strong> {formatINR(result.decision.shortfall)} short. {result.decision.choice}
        </p>
      ) : null}
      {view === "reviewed" && result.openIssues.length > 0 ? (
        <section aria-labelledby="open-title" className="rounded-xl border border-fail-line bg-fail px-5 py-4">
          <h2 id="open-title" className="font-semibold text-fail-ink"><span aria-hidden="true">⚠ </span>Still open after review</h2>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm">
            {result.openIssues.map((i) => <li key={i.id}><span className="text-ink">{i.problem}</span> <span className="text-muted">Fix: {i.fix}</span></li>)}
          </ul>
        </section>
      ) : null}
      {details.length > 0 ? (
        <ul className="num flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted" aria-label="What review changed">
          {details.map((d) => <li key={d}>{d}</li>)}
        </ul>
      ) : null}
    </>
  );
}

function Header({ input, result, view, setView }: Pick<Props, "input" | "result"> & { view: PlanView; setView: (v: PlanView) => void }) {
  const ready = result.outcome === "checked";
  const heading = useRef<HTMLHeadingElement>(null);
  // The run just finished: move focus to the plan's title so keyboard and screen-reader users land on it.
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h1 ref={heading} tabIndex={-1} className="text-4xl font-bold tracking-tight focus:outline-none sm:text-5xl">{input.eventType} plan, {ready ? "ready" : "drafted"}</h1>
        <p className="num text-lg text-muted">
          {formatEventDate(input.date)} for {input.guests} guests on a {formatINR(input.budget)} budget ·{" "}
          <span className={ready ? "text-teal" : "text-gold"}>{OUTCOME_LABEL[result.outcome]}</span>
        </p>
      </div>
      <ViewToggle view={view} onChange={setView} />
      <p className="text-xl font-semibold text-pretty text-gold" aria-live="polite">{reviewHeadline(result, input.budget)}</p>
    </div>
  );
}

export function ResultScreen({ input, result, sample, onShowFeed, onNew }: Props) {
  const [view, setView] = useState<PlanView>("reviewed");
  const plan = view === "first" ? result.firstDraft : result.plan;
  const checks = view === "first" ? result.firstDraftChecks : result.checks;
  return (
    <div className="enter mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-10 sm:px-8 lg:py-14">
      {sample ? <SampleLabel /> : null}
      <Header input={input} result={result} view={view} setView={setView} />
      <Notes result={result} view={view} />
      <div className="grid items-start gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="flex min-w-0 flex-col gap-6">
          <ScheduleCard plan={plan} />
          <ChecklistCard key={`${view}-${plan.version}`} plan={plan} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <BudgetCard plan={plan} limit={input.budget} />
          <TrustReport result={result} checks={checks} view={view} />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={onShowFeed} className="rounded-xl border border-line px-5 py-3 font-semibold transition-colors hover:border-ink">See how the agents got here</button>
        <button type="button" onClick={onNew} className="rounded-xl bg-gold px-5 py-3 font-semibold text-night transition-colors hover:bg-[#f1c066] active:translate-y-px">Plan another event</button>
      </div>
    </div>
  );
}
