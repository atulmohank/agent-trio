import type { Plan } from "@/lib/schemas/plan";
import { Card } from "./Card";

export function ScheduleCard({ plan }: { plan: Plan }) {
  return (
    <Card id="schedule-title" title="Schedule" meta={`${plan.schedule.length} slots`}>
      <ol className="flex flex-col">
        {plan.schedule.map((slot) => (
          <li key={`${slot.start}-${slot.activity}`} className="grid grid-cols-[7.5rem_1fr] gap-4 border-l-2 border-line py-2.5 pl-4 sm:grid-cols-[8.5rem_1fr]">
            <span className="num font-semibold text-gold">{slot.start}–{slot.end}</span>
            <span className="min-w-0 break-words">{slot.activity}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
