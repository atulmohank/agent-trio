"use client";

import { useState } from "react";
import type { Plan } from "@/lib/schemas/plan";
import { Card } from "./Card";

const due = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const byDate = (d: string) => due.format(new Date(`${d}T00:00:00Z`));

/** Tasks in due-date order, each with owner and deadline. New tasks start unchecked. */
export function ChecklistCard({ plan }: { plan: Plan }) {
  const [done, setDone] = useState<Set<number>>(() => new Set());
  const tasks = plan.checklist.map((task, index) => ({ task, index })).toSorted((a, b) => a.task.dueDate.localeCompare(b.task.dueDate));
  const toggle = (i: number) => setDone((prev) => {
    const next = new Set(prev);
    if (!next.delete(i)) next.add(i);
    return next;
  });
  return (
    <Card id="checklist-title" title="Checklist" meta={`${done.size} of ${tasks.length} done`}>
      <ul className="flex flex-col gap-1">
        {tasks.map(({ task, index }) => (
          <li key={index}>
            <label className="flex cursor-pointer gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-raised">
              <input type="checkbox" checked={done.has(index)} onChange={() => toggle(index)} className="mt-1 size-4.5 shrink-0 accent-teal" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={`break-words ${done.has(index) ? "text-muted line-through" : ""}`}>{task.task}</span>
                <span className="num text-sm text-muted">
                  {task.owner} · by {byDate(task.dueDate)}
                  {task.actToday ? <strong className="ml-2 rounded-full border border-warn-line bg-warn px-2 py-0.5 text-xs text-gold">Act today</strong> : null}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </Card>
  );
}
