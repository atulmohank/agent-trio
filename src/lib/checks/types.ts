import type { Section } from "@/lib/schemas/plan";

export type CheckStatus = "passed" | "failed" | "warning" | "pending";

export type CheckResult = {
  id: string;
  label: string;
  section: Section | "review";
  status: CheckStatus;
  /** Required checks must pass before a plan can be marked Checked. */
  required: boolean;
  /** Human-readable proof, e.g. "150 meals for 150 guests". */
  evidence: string;
};

export type CheckContext = {
  guests: number;
  budgetLimit: number;
  needsFood: boolean;
  needsSeating: boolean;
};

export const STATUS_LABEL: Record<CheckStatus, string> = {
  passed: "Passed",
  failed: "Failed",
  warning: "Warning",
  pending: "Pending",
};

/** A check row from its fixed identity (id, label, section, required) plus this run's status and evidence. */
export function check(
  base: Pick<CheckResult, "id" | "label" | "section" | "required">,
  status: CheckStatus,
  evidence: string,
): CheckResult {
  return { ...base, status, evidence };
}
