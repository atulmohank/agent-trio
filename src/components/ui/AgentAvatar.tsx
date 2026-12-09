import type { AgentName } from "@/lib/schemas/events";
import { AGENTS } from "../agents";

const SIZE = { sm: "size-8 text-xs", md: "size-10 text-sm" } as const;

/** Initial in a ring of the agent's colour. Decorative: the agent's name is always written next to it. */
export function AgentAvatar({ agent, size = "md" }: { agent: AgentName; size?: keyof typeof SIZE }) {
  const meta = AGENTS[agent];
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full border-2 bg-night font-semibold ${SIZE[size]} ${meta.ring} ${meta.text}`}>
      {meta.initial}
    </span>
  );
}
