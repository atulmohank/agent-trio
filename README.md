# Agent Trio — AI event planner

**Three Gemini agents plan your event, and one of them tries to break the plan before you see it.**

**Live:** https://agent-trio-one.vercel.app ·
[View a completed run · Recorded production run · 22 seconds](docs/production-run.md)

**Try it (about 30 seconds):**

1. Open the live link. The form is filled with a college fest: 20 Feb 2027, ₹50,000, 150 guests.
2. Press **Start planning** and watch the feed: Mastermind assigns the work, Workhorse drafts it,
   and Devil's Advocate checks every number and sends failures back.
3. On the final plan, switch **First draft | Reviewed plan** to see what review changed.
4. Back on the form, press **Try a broken plan** to run a labelled sample with a planted mistake
   (100 guests, 80 chairs) through the same review loop.

> The free Gemini tier allows about 20 requests per model per day, and one plan takes about
> 5. The app works through a chain of 5 Gemini models when one runs out (see
> [Quota resilience](#quota-resilience)). If every model is spent, it says so plainly, with Retry.

![Devil's Advocate's FAIL card in the live feed: ₹54,500 planned, ₹50,000 limit, ₹4,500 over](docs/img/prod-fail-card.png)

![The reviewed plan: Checked, ₹4,500 over in the first draft then within budget after review, all 12 checks passed](docs/img/prod-reviewed-plan.png)

*Both screenshots come from the recorded production run below, unedited.*

## Problem statement → where it lives

| Problem statement | Code |
|---|---|
| User enters event type, date, budget and number of guests | [PlanForm.tsx](src/components/landing/PlanForm.tsx), validated by [input.ts](src/lib/schemas/input.ts) (Zod, client and server) |
| Mastermind breaks the task into steps and assigns them | [mastermind.ts](src/lib/agents/prompts/mastermind.ts), called from [run-workflow.ts](src/lib/workflow/run-workflow.ts) |
| Workhorse completes each step | [workhorse.ts](src/lib/agents/prompts/workhorse.ts); drafts and revisions merged in [assemble.ts](src/lib/plan/assemble.ts) |
| Devil's Advocate checks for mistakes and risks and sends work back | [devils-advocate.ts](src/lib/agents/prompts/devils-advocate.ts) + code checks in [src/lib/checks/](src/lib/checks/run-checks.ts); send-back loop in [review.ts](src/lib/workflow/review.ts) |
| A schedule, budget split and checklist | [plan.ts](src/lib/schemas/plan.ts); shown by [ScheduleCard](src/components/result/ScheduleCard.tsx), [BudgetCard](src/components/result/BudgetCard.tsx), [ChecklistCard](src/components/result/ChecklistCard.tsx) |
| Overspending, clashing timings, forgotten items | [budget.ts](src/lib/checks/budget.ts), [schedule.ts](src/lib/checks/schedule.ts), [quantities.ts](src/lib/checks/quantities.ts), [venue.ts](src/lib/checks/venue.ts), [completeness.ts](src/lib/checks/completeness.ts) |
| "A single AI may not catch its own mistakes" | The plan is **Checked** only when every required code check passes; an AI "pass" can never override a failed code check ([review.ts](src/lib/workflow/review.ts)) |
| Built and deployed | Next.js on Vercel; the run streams live from [/api/plan](src/app/api/plan/route.ts) |

## How the 3 agents work

1. **Mastermind** (1 call) reads the 4 inputs and assigns three jobs to Workhorse: schedule,
   budget and checklist, with a one-line summary of the main constraint (usually the budget per
   guest) and what the event needs (food, seating).
2. **Workhorse** (1 call) returns one structured plan covering all three. Every budget line has a
   quantity and unit price; every checklist task has an owner and a due date.
3. **Devil's Advocate** reviews the assembled plan in two layers:
   - 11 deterministic **code checks** with evidence (for example
     "₹54,500 planned · ₹50,000 limit · ₹4,500 over");
   - an **AI review** for what code cannot see (missing setup time, unrealistic prices).
4. Failing sections go back to Workhorse with the issue list. Workhorse revises only those
   sections, and **all** checks rerun on the merged plan, because a fix can break something
   else. Only Devil's Advocate can mark an issue Fixed.
5. At most 3 review rounds and 7 agent calls, under a 105-second run deadline. If time runs
   out, you get the latest complete draft with unfinished checks marked Pending. If there is
   no draft yet, you get a clear error with Retry. Never an invented plan.

Every step streams to the browser as it happens (newline-delimited JSON), so the feed shows the
real repair path, including model switches and retries.

### Runtime prompts

Each file opens with the agent's **inputs, job, output and handoff**, then the system prompt:

- [Mastermind](src/lib/agents/prompts/mastermind.ts) · assigns the work
- [Workhorse](src/lib/agents/prompts/workhorse.ts) · builds and revises the plan
- [Devil's Advocate](src/lib/agents/prompts/devils-advocate.ts) · checks and requests fixes

Every model response is validated with Zod ([agents.ts](src/lib/schemas/agents.ts)) before use.

## A real repair trace

From the deployed app, 9 Dec 2026, live Gemini, college fest for 150 guests on ₹50,000
([full page with screenshots](docs/production-run.md)):

```text
Mastermind        Assigned the work (₹50,000 cap, ₹333 per guest)
Workhorse         First draft submitted · 5 slots, 7 budget lines, 6 tasks, ₹54,500 total
Devil's Advocate  FAIL · round 1
                  Within budget: ₹54,500 planned · ₹50,000 limit · ₹4,500 over
                  Review: no setup or registration slot before the opening ceremony
Devil's Advocate  Sent back to Workhorse: budget, schedule
Workhorse         Revision submitted · 6 slots, 7 budget lines, 6 tasks, ₹47,000 total
Devil's Advocate  ✓ Fixed after recheck
Devil's Advocate  ✓ Round 2 review passed. Every required check is green.

Result: Checked · ₹47,000 of ₹50,000 · all 12 checks passed · 2 rounds · 5 agent calls · 22 s
```

This is the last verified live result. Later changes (the model chain and the broken-plan button)
were tested with mocked Gemini responses only, so the shared free quota stays available for judges.

## The broken-plan demo

**Try a broken plan** runs a labelled sample through the real review loop: a college workshop for
100 guests with only 80 chairs and ₹400 left, chairs at ₹30 each. Devil's Advocate catches the
chair shortage. Adding 20 chairs costs ₹600, which puts the plan ₹200 over budget, and Devil's
Advocate catches that too and sends it back again. The sample is labelled on every screen.

The regression test ([broken-plan.test.ts](tests/broken-plan.test.ts)) uses a fixed intermediate
draft to prove that adding the 20 chairs without another adjustment fails the budget check, and
[route.test.ts](tests/route.test.ts) sends the button's exact request through the API route and the
UI's state reducer and checks the feed shows that repair path.

## Quota resilience

The server tries an ordered chain of Gemini models, all confirmed working for this project
([model-chain.ts](src/lib/agents/model-chain.ts)):

`gemini-3.5-flash → gemini-3.7-flash → gemini-3.5-flash-lite → gemini-3.1-flash-lite → gemini-3.8-flash`

- On a 429 (quota), a 503 (overloaded) or a call slower than 30 s, it moves to the next model and
  the feed says so. A spent model is not asked again in the same run.
- Waits count toward the run deadline.
- When the whole chain is spent, the run stops with "Planning stopped" and Retry.
- Override the chain with `GEMINI_MODELS` (comma-separated, in order).

## Run it locally

Needs Node 22+ and a Gemini API key.

```bash
npm install
echo GEMINI_API_KEY=your-key > .env.local   # server-side only, never sent to the browser
npm run dev                                 # http://localhost:3000
```

Optional: `GEMINI_MODELS=gemini-3.5-flash,gemini-3.7-flash` to set your own model chain.

## Test

```bash
npm test            # Vitest, mocked Gemini, no key needed
npm run lint        # ESLint (files < 200 lines, functions < 40 lines, no any)
npm run typecheck
npm run build
```

The tests cover every case in [SPEC.md](SPEC.md): exact-budget equality, empty sections, missing
quantities, adjacent time slots, ₹0 free items, a repair that introduces a new failure, an AI pass
overridden by a failed code check, a deadline that leaves checks Pending, the broken-plan fixture,
the model chain, and the NDJSON stream split across chunks.

**Accessibility:** axe reported zero violations on the landing page. Every status has a text label,
the feed has a screen-reader status line, and all controls work by keyboard with visible focus.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zod 4 · Google Gen AI SDK
(Gemini) · Vitest · Vercel.

## Key prompts

PROMPTS.md holds every phase prompt verbatim. These are the passages that shaped the app most,
quoted exactly:

> 3. The deterministic code checks in src/lib/checks/, with evidence
>    strings; an AI pass can never override a failed code check.

*Phase A.* Trust has to come from arithmetic, not from a model agreeing with itself.

> - On timeout: return the latest complete draft with unfinished checks
>   marked Pending. If no complete draft exists yet, emit a terminal
>   failure event with a clear reason — never an empty or invented plan.

*Phase A.* Defines honest failure up front, so a slow model can never produce fake output.

> Separately, run the live acceptance event through the real API route
> with real Gemini. A first-round pass is valid. If credentials or quota
> block it, report it as unverified.

*Phase A.* Mocks prove the logic; one real run proves the integration, and it must not be faked.

> - The toggle and result headline show what actually changed: schedule,
>   budget or checklist changes, or "Passed on first review". Use a
>   ₹-over-budget message only when the event data supports it.

*Phase B.* Every claim the UI makes has to be derived from the run's data.

> LIVE CALLS: Make zero live Gemini calls or quota probes in Phase C.
> Test model fallback and the broken-plan workflow with mocks only.

*Phase C.* The free quota is shared with the judges, so the final phase spends none of it.

## Credits

UI direction designed in [Google Stitch](https://stitch.withgoogle.com) ("Marigold Night").
Plans generated by Google [Gemini](https://ai.google.dev) through the Google Gen AI SDK.
Built for the Agent Trio (AI Event Planner) hackathon problem statement.
