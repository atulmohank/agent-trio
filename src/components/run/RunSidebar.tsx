import { formatEventDate } from "@/lib/client/announce";
import type { RunState } from "@/lib/client/run-state";
import { formatINR } from "@/lib/format";
import { AGENT_ORDER, AGENTS } from "../agents";
import { AgentAvatar } from "../ui/AgentAvatar";
import { ProgressCard } from "./ProgressCard";

const CARD = "rounded-2xl border border-line bg-surface p-5";

function EventCard({ state }: { state: RunState }) {
  const input = state.input;
  if (!input) return null;
  const rows: [string, string][] = [["Event", input.eventType], ["Date", formatEventDate(input.date)], ["Budget", formatINR(input.budget)], ["Guests", `${input.guests}`]];
  return (
    <section aria-labelledby="ev-title" className={CARD}>
      <h2 id="ev-title" className="mb-3 text-base font-semibold">Your event</h2>
      <dl className="num flex flex-col gap-2 text-sm">
        {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="min-w-0 truncate text-right">{v}</dd></div>)}
      </dl>
    </section>
  );
}

function agentStatus(state: RunState, agent: (typeof AGENT_ORDER)[number]): string {
  if (state.active?.agent === agent) return "Working…";
  if (state.status === "complete" || state.done.includes(agent)) return "Done";
  return "Waiting";
}

function AgentsCard({ state }: { state: RunState }) {
  return (
    <section aria-labelledby="ag-title" className={CARD}>
      <h2 id="ag-title" className="mb-3 text-base font-semibold">Agents</h2>
      <ul className="flex flex-col gap-3">
        {AGENT_ORDER.map((agent) => (
          <li key={agent} className="flex items-center gap-3 text-sm">
            <AgentAvatar agent={agent} size="sm" />
            <span className="flex-1">{AGENTS[agent].name}</span>
            <span className={state.active?.agent === agent ? AGENTS[agent].text : "text-muted"}>{agentStatus(state, agent)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Desktop: three cards. Mobile: one condensed line. */
export function RunSidebar({ state }: { state: RunState }) {
  const input = state.input;
  return (
    <>
      <p className="num truncate rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted lg:hidden">
        {input ? `${input.eventType} · ${formatEventDate(input.date)} · ${formatINR(input.budget)} · ${input.guests} guests` : "Starting…"}
      </p>
      <aside className="hidden flex-col gap-5 lg:flex" aria-label="Run details">
        <EventCard state={state} />
        <ProgressCard state={state} />
        <AgentsCard state={state} />
      </aside>
    </>
  );
}
