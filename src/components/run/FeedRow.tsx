import type { ReactNode } from "react";
import type { AgentName } from "@/lib/schemas/events";
import { AGENTS } from "../agents";
import { AgentAvatar } from "../ui/AgentAvatar";

const clock = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

type Props = { agent: AgentName; at: number; title: ReactNode; children?: ReactNode };

/** One feed entry: who, when, what happened, and optional detail. */
export function FeedRow({ agent, at, title, children }: Props) {
  const meta = AGENTS[agent];
  return (
    <li className="enter flex gap-4">
      <AgentAvatar agent={agent} />
      <div className="flex min-w-0 flex-1 flex-col gap-3 pt-1">
        <p className="flex flex-wrap items-baseline gap-x-3 text-sm">
          <span className={`font-semibold ${meta.text}`}>{meta.name}</span>
          <time className="num text-muted" dateTime={new Date(at).toISOString()}>{clock.format(at)}</time>
        </p>
        <div className="text-base text-pretty text-ink">{title}</div>
        {children}
      </div>
    </li>
  );
}
