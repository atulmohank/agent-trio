import type { AgentName } from "@/lib/schemas/events";

export type AgentMeta = { name: string; role: string; initial: string; text: string; ring: string };

/** One hue per agent, used on every screen. Roles match SPEC.md wording. */
export const AGENTS: Record<AgentName, AgentMeta> = {
  mastermind: { name: "Mastermind", role: "Assigns the work", initial: "M", text: "text-gold", ring: "border-gold" },
  workhorse: { name: "Workhorse", role: "Builds the plan", initial: "W", text: "text-teal", ring: "border-teal" },
  "devils-advocate": { name: "Devil’s Advocate", role: "Checks and requests fixes", initial: "D", text: "text-coral", ring: "border-coral" },
};

export const AGENT_ORDER: AgentName[] = ["mastermind", "workhorse", "devils-advocate"];
