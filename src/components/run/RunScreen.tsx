"use client";

import { useEffect, useRef, useState } from "react";
import { announce } from "@/lib/client/announce";
import type { RunState } from "@/lib/client/run-state";
import type { PlanRequestBody } from "@/lib/client/stream-plan";
import { AGENTS } from "../agents";
import { ResultScreen } from "../result/ResultScreen";
import { AgentAvatar } from "../ui/AgentAvatar";
import { SampleLabel } from "../ui/SampleLabel";
import { FeedEntry } from "./FeedItems";
import { RunProblem } from "./RunProblem";
import { RunSidebar } from "./RunSidebar";
import { useRun } from "./use-run";

type Props = { body: PlanRequestBody; onRetry: () => void; onNew: () => void };

function Working({ state }: { state: RunState }) {
  if (!state.active) return null;
  const meta = AGENTS[state.active.agent];
  return (
    <li className="flex items-center gap-4 text-muted">
      <AgentAvatar agent={state.active.agent} />
      <span>{meta.name}: {state.active.task}…</span>
      <span aria-hidden="true" className={`flex gap-1 ${meta.text}`}><span className="dot">●</span><span className="dot">●</span><span className="dot">●</span></span>
    </li>
  );
}

function Feed({ state }: { state: RunState }) {
  const limit = state.input?.budget ?? null;
  const heading = useRef<HTMLHeadingElement>(null);
  // Runs on mount: when a run starts, and when returning from the result to the feed.
  useEffect(() => heading.current?.focus(), []);
  return (
    <section aria-labelledby="run-title" className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line pb-5">
        <h1 id="run-title" ref={heading} tabIndex={-1} className="text-3xl font-bold tracking-tight focus:outline-none sm:text-4xl">
          The trio is planning your {state.input?.eventType ?? "event"}
        </h1>
        <p className="num text-gold">Round {Math.max(1, state.round)} of {state.maxRounds}</p>
      </div>
      {state.sample ? <SampleLabel /> : null}
      <ol className="flex flex-col gap-8" aria-label="Agent activity">
        {state.feed.map((item) => <FeedEntry key={item.id} item={item} limit={limit} />)}
        <Working state={state} />
      </ol>
    </section>
  );
}

function RunLayout({ state, onRetry, onNew, onBack }: Omit<Props, "body"> & { state: RunState; onBack: (() => void) | null }) {
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-8 sm:px-8 lg:grid-cols-[17rem_1fr] lg:gap-10 lg:py-12">
      <RunSidebar state={state} />
      <div className="flex min-w-0 flex-col gap-8">
        <Feed state={state} />
        <RunProblem state={state} onRetry={onRetry} onNew={onNew} />
        {state.status === "running" ? <p className="rounded-xl border border-line bg-surface px-5 py-4 text-sm text-muted">Keep this tab open: the plan streams to this page as the agents work.</p> : null}
        {onBack ? <button type="button" onClick={onBack} className="w-fit rounded-xl bg-gold px-5 py-3 font-semibold text-night hover:bg-[#f1c066]">Back to the plan</button> : null}
      </div>
    </div>
  );
}

export function RunScreen({ body, onRetry, onNew }: Props) {
  const state = useRun(body);
  const [showFeed, setShowFeed] = useState(false);
  return (
    <>
      {/* One live region for the whole run, kept across the switch to the result, so the outcome is announced. */}
      <p role="status" aria-live="polite" className="sr-only">{announce(state)}</p>
      {state.status === "complete" && state.result && state.input && !showFeed ? (
        <ResultScreen input={state.input} result={state.result} sample={state.sample !== null} onShowFeed={() => setShowFeed(true)} onNew={onNew} />
      ) : (
        <RunLayout state={state} onRetry={onRetry} onNew={onNew} onBack={showFeed ? () => setShowFeed(false) : null} />
      )}
    </>
  );
}
