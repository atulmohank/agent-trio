# Recorded production run · 22 seconds

One real event, submitted through the deployed UI at https://agent-trio-one.vercel.app on
9 Dec 2026, with live Gemini calls. Nothing below is mocked or edited. This is the last
verified live result; later changes were tested with mocks only, to save the free-tier quota.

**Event:** College fest · Sat, 20 Feb 2027 · ₹50,000 budget · 150 guests

## Devil's Advocate catches the overspend

![The live feed: Workhorse's first draft totals ₹54,500 and Devil's Advocate's FAIL card shows ₹54,500 planned, ₹50,000 limit, ₹4,500 over](img/prod-fail-card.png)

## The reviewed plan

![The final plan: Checked, ₹4,500 over in the first draft then within budget after review, ₹47,000 of ₹50,000, all 12 checks passed](img/prod-reviewed-plan.png)

## Repair trace (as shown in the live feed)

| Time | Agent | Event |
|---|---|---|
| 11:23:56 | Mastermind | Assigned the work: schedule, budget and checklist, with a ₹50,000 cap |
| 11:24:01 | Workhorse | First draft submitted · 5 slots, 7 budget lines, 6 tasks, **₹54,500** total |
| 11:24:06 | Devil's Advocate | **FAIL, round 1.** Within budget: ₹54,500 planned · ₹50,000 limit · **₹4,500 over**. Review issue: the schedule has no setup or registration slot before the opening ceremony |
| 11:24:06 | Devil's Advocate | Sent back to Workhorse: budget, schedule |
| 11:24:09 | Workhorse | Revision submitted · 6 slots, 7 budget lines, 6 tasks, **₹47,000** total |
| 11:24:11 | Devil's Advocate | ✓ Fixed after recheck |
| 11:24:11 | Devil's Advocate | ✓ Round 2 review passed. Every required check is green |

**Result:** Checked · 2 rounds · 5 agent calls · 22 s from submit to final plan ·
₹47,000 of ₹50,000 (₹3,000 left) · all 12 checks passed (11 code checks plus Devil's
Advocate's review).

What the revision changed: buffet lunch ₹200 → ₹180 a plate, chairs ₹40 → ₹30, sound
₹8,000 → ₹7,000, contingency ₹4,500 → ₹2,500, and a new 09:00–10:00 setup and
registration slot. Free campus venue kept at ₹0, flagged "Campus venue assumed free ·
confirm availability".
