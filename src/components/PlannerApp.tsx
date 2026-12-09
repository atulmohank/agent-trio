"use client";

import { useState } from "react";
import type { PlanRequestBody } from "@/lib/client/stream-plan";
import type { EventInput } from "@/lib/schemas/input";
import { Landing } from "./landing/Landing";
import { RunScreen } from "./run/RunScreen";
import { SiteFooter, SiteHeader } from "./ui/Brand";

type Screen = { name: "form" } | { name: "run"; body: PlanRequestBody; attempt: number };

/** One page, three screens: the form, the live run, and the final plan (shown by RunScreen). */
export function PlannerApp() {
  const [screen, setScreen] = useState<Screen>({ name: "form" });
  const run = (body: PlanRequestBody) => {
    setScreen({ name: "run", body, attempt: 1 });
    window.scrollTo({ top: 0 });
  };
  const start = (input: EventInput) => run({ input });
  const startSample = () => run({ sample: "broken-plan" });
  const retry = () => setScreen((s) => (s.name === "run" ? { ...s, body: { ...s.body }, attempt: s.attempt + 1 } : s));
  const home = () => setScreen({ name: "form" });

  return (
    <>
      <a href="#main" className="sr-only rounded-md bg-gold px-4 py-2 text-night focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10">
        Skip to content
      </a>
      <SiteHeader onHome={home} />
      <main id="main" className="flex-1 scroll-mt-4">
        {screen.name === "form" ? (
          <Landing onSubmit={start} onSample={startSample} />
        ) : (
          <RunScreen key={screen.attempt} body={screen.body} onRetry={retry} onNew={home} />
        )}
      </main>
      <SiteFooter />
    </>
  );
}
