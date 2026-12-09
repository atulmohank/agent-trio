import type { EventInput } from "@/lib/schemas/input";
import { AGENT_ORDER, AGENTS } from "../agents";
import { AgentAvatar } from "../ui/AgentAvatar";
import { PlanForm } from "./PlanForm";

function AgentPills() {
  return (
    <ul className="flex flex-wrap gap-3" aria-label="The three agents">
      {AGENT_ORDER.map((agent) => (
        <li key={agent} className="flex items-center gap-3 rounded-full border border-line bg-surface py-1.5 pr-5 pl-1.5">
          <AgentAvatar agent={agent} size="sm" />
          <span className="flex flex-col leading-tight">
            <span className={`text-sm font-semibold ${AGENTS[agent].text}`}>{AGENTS[agent].name}</span>
            <span className="text-sm text-muted">{AGENTS[agent].role}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const STEPS = [
  "Mastermind reads your event and assigns the schedule, budget and checklist.",
  "Workhorse builds one plan: time slots, priced budget lines and tasks with owners and deadlines.",
  "Devil’s Advocate rechecks every number in code, then reviews for risks. Anything wrong goes back to Workhorse, up to 3 rounds.",
];

function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-6 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
        <h2 id="how-title" className="text-3xl font-semibold">How the trio works</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {AGENT_ORDER.map((agent, i) => (
            <li key={agent} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-6">
              <AgentAvatar agent={agent} />
              <h3 className="text-lg font-semibold">
                <span className={AGENTS[agent].text}>{AGENTS[agent].name}</span> · {AGENTS[agent].role}
              </h3>
              <p className="text-pretty text-muted">{STEPS[i]}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Landing({ onSubmit, onSample }: { onSubmit: (input: EventInput) => void; onSample: () => void }) {
  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 pt-10 pb-16 sm:px-8 lg:grid-cols-[1fr_26rem] lg:gap-x-16 lg:pt-20">
        <h1 className="enter text-[2.6rem] leading-[1.02] font-bold tracking-tight sm:text-6xl lg:col-start-1 lg:row-start-1 lg:self-start lg:pt-16">
          Three agents plan it. One of them tries to break it.
        </h1>
        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PlanForm onSubmit={onSubmit} onSample={onSample} />
        </div>
        <div className="flex flex-col gap-8 lg:col-start-1 lg:row-start-2">
          <p className="max-w-xl text-lg text-pretty text-muted">
            Get a schedule, budget split, and checklist for your event, then see what changed during review.
          </p>
          <AgentPills />
        </div>
      </section>
      <HowItWorks />
    </>
  );
}
