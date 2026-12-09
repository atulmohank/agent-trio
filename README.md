# Agent Trio — AI event planner

[![CI](https://github.com/atulmohank/agent-trio/actions/workflows/ci.yml/badge.svg)](https://github.com/atulmohank/agent-trio/actions/workflows/ci.yml)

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
     Its verdict and its issue list must agree: an explicit "fail" never becomes Checked, a "pass"
     that lists a blocking issue is treated as a fail, and non-blocking suggestions stay visible as
     an advisory row without blocking the plan ([run-checks.ts](src/lib/checks/run-checks.ts)).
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
cp .env.example .env.local   # then set GEMINI_API_KEY (server-side only, never sent to the browser)
npm run dev                  # http://localhost:3000
```

Optional: `GEMINI_MODELS=gemini-3.5-flash,gemini-3.7-flash` to set your own model chain.

## Test

```bash
npm test                  # Vitest, mocked Gemini, no key needed
npm run test:coverage     # same tests with V8 coverage
npm run lint -- --max-warnings 0   # ESLint (files < 200 lines, functions < 40 lines, no any)
npm run typecheck
npm run build
```

[CI](.github/workflows/ci.yml) runs all five on every push to `main`, with no secrets.
90 tests in 15 files: engine, checks, workflow and the API route run in Node; React components run in
jsdom with React Testing Library. Coverage: 90% of statements, 80% of branches, 92% of lines.

The tests cover every case in [SPEC.md](SPEC.md): exact-budget equality, empty sections, missing
quantities, adjacent time slots, ₹0 free items, a repair that introduces a new failure, an AI pass
overridden by a failed code check, a deadline that leaves checks Pending, the broken-plan fixture,
the model chain, and the NDJSON stream split across chunks. They also cover the AI verdict matrix
(explicit fail with no issues, pass with suggestions only, pass with a blocking issue, AI pass with a
failed code check), one AI issue counted as one problem, a missing quantity shown as a pending total,
form errors linked by `aria-describedby`, and focus moving to the plan title when a run finishes.

**Accessibility:** axe reported zero violations on the landing page. Every status has a text label,
the feed has a screen-reader status line, and all controls work by keyboard with visible focus.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Zod 4 · Google Gen AI SDK
(Gemini) · Vitest · Vercel.

## Key prompts

Five whole prompts, quoted verbatim from [PROMPTS.md](PROMPTS.md), which logs every prompt in order. Open one to read it in full.

**Planning · Understand the problem statement (9:20 IST).** Before any code: transcribe the brief word for word and turn it into a checklist, so nothing in the problem statement gets missed.

<details><summary>Read the prompt</summary>

```text
ROLE: You are a product thinker helping me in a 4-hour hackathon (PromptWars x Syntax Squad). I build by vibe coding, not hand-coding.
CONTEXT: The attached image is the official problem statement.
TASK:
1. First, write out the problem statement word for word from the image, so I can confirm nothing is missed.
2. Then list every hard requirement in it as a checklist (inputs, agents, outputs, "build and deploy", etc.).
3. Explain in plain English how the 3 agents should hand work to each other, what "sends work back to be fixed" should look like in practice, and 3 real mistakes the Devil's Advocate should catch.
OUTPUT: Short bullets, under 250 words total (excluding the transcript). Then ask me 3 quick questions to check I understood.
DONE WHEN: I understand the agent loop and have a requirements checklist to build against.
```

</details>

**Stitch UI preview (09:44 IST).** Design before code, with fixed example numbers, so the screens could be checked for consistency and approved before anything was built.

<details><summary>Read the prompt</summary>

```text
PROMPT #4 – STITCH UI PREVIEW (no app code)
ROLE: You are a UI designer using the Google Stitch MCP to preview the
screens of a hackathon web app. Design only, no app code.
CONTEXT: Hackathon problem: "The Agent Trio (AI Event Planner)". The user
enters event type, date, budget and number of guests, and three AI agents
(Mastermind, Workhorse, Devil's Advocate) create a schedule, budget split
and checklist. Devil's Advocate checks for mistakes and risks and sends
work back to be fixed. See SPEC.md. Example data for every screen:
college fest, ₹50,000 budget, 150 guests.
TASK: Create a NEW Stitch project (do not reuse any existing project) and
generate 3 full-page, visually rich screens in a dark, premium style:
1. Landing + input form: event type, date, budget, number of guests,
   pre-filled with the example.
2. "Agents at work": chat-style feed with 3 agent avatars. Devil's
   Advocate messages show a red FAIL card with real numbers (e.g. budget
   total ₹54,000 vs ₹50,000 limit, +₹4,000 over). Fixes show a green
   "v2 FIXED" card (total now ₹50,000).
3. Final plan: schedule, budget split, checklist, a "Checked by Devil's
   Advocate" trust card, and a toggle switching between "Single AI
   draft" (mistakes shown in red) and "Agent Trio plan" (fixed, in green).
CONSTRAINTS:
- Use Google Stitch for all 3 screens. Apply frontend-design and
  web-design-guidelines.
- Same dark premium style across all 3 screens (one consistent palette,
  type and spacing).
- All numbers must be consistent with the example (₹50,000, 150 guests).
- Do NOT write any app code, do NOT create or edit repo files, do NOT
  edit SPEC.md.
OUTPUT: Show me the 3 Stitch screens (images or links) and the Stitch
project name. Give each screen a one-line description. List which skills
you applied.
DONE WHEN: I can see all 3 screens. Then STOP and wait for my approval
before doing anything else.
```

</details>

**Phase A · Agent engine and checks (10:17 IST).** Code checks that an AI pass cannot override, honest failure instead of invented plans, and one real Gemini run that must not be faked.

<details><summary>Read the prompt</summary>

```text
ROLE: You are a senior Next.js + TypeScript engineer building for an
AI-judged hackathon.
CONTEXT: Read SPEC.md fully — it is the single source of truth. The repo
is scaffolded and deployed. This is Phase A of 3.
TASK: Build the agent engine and checks, no UI polish yet:
1. Read SPEC.md and inspect the scaffold, show the proposed folder
   structure, then continue directly into implementation.
2. The 3 agents (Mastermind, Workhorse, Devil's Advocate) as server-side
   Gemini calls, each with its own prompt file in
   src/lib/agents/prompts/, following the SPEC's agent flow.
3. The deterministic code checks in src/lib/checks/, with evidence
   strings; an AI pass can never override a failed code check.
4. One API route that runs the whole loop and streams workflow events
   (for the live feed later).
5. All Vitest tests listed in SPEC.md.
CONSTRAINTS: Use skills vitest and vercel-react-best-practices. Use
Context7 for the current Gemini SDK docs. Zod on inputs and on every
model response. Files < 200 lines, functions < 40 lines, no any, no
console.log. Gemini key only from env (GEMINI_API_KEY) — never commit
or log it. Append this prompt verbatim to PROMPTS.md with an IST
timestamp.
EXECUTION AND ACCEPTANCE:
- Limit: 7 logical agent calls (1 Mastermind + up to 3 Workhorse/
  Devil's Advocate pairs) across at most 3 review rounds. 429 retries
  are bounded separately and their waits count toward the overall
  deadline.
- On timeout: return the latest complete draft with unfinished checks
  marked Pending. If no complete draft exists yet, emit a terminal
  failure event with a clear reason — never an empty or invented plan.
- Stream typed workflow events as they happen. Verify the client
  receives an event before completion and that each run emits exactly
  one terminal event.
- After every repair, rerun all required deterministic checks against
  the assembled draft.
- Vitest uses controlled Gemini responses (no credentials needed).
  Separately, run the live acceptance event through the real API route
  with real Gemini. A first-round pass is valid. If credentials or quota
  block it, report it as unverified.
OUTPUT: Code + tests, then a short report: files created, skills used,
test results, and for the live run: rounds, final budget, check results.
DONE WHEN: lint, typecheck, tests and build pass, and the live event
(college fest, 20 Feb 2027, ₹50,000, 150 guests) has run end-to-end
through the API with real Gemini output. Commit and push only the
Phase A files.
```

</details>

**Phase B · UI wired to the live stream (10:53 IST).** Every UI claim has to come from the run’s data, and the deploy has to be proven with a real event, or reported as blocked.

<details><summary>Read the prompt</summary>

```text
ROLE: You are a senior Next.js + TypeScript UI engineer building for an
AI-judged hackathon.
CONTEXT: Phase A is done (engine, checks, streaming /api/plan, 44 tests).
SPEC.md is the source of truth. Visual references: the 3 attached
Google Stitch screenshots (screen1_landing.png, screen2_agents.png,
screen3_final.png), "Marigold Night" design system. This is Phase B of 3.
TASK: Build the 3 screens wired to the real /api/plan stream:
1. Landing + form. "Try a broken plan" as a secondary, visibly disabled
   control until Phase C wires it. Replace "Takes about 40 seconds"
   with "You'll see each step as the agents work."
2. Agents at work: live feed rendered from the streamed events,
   including model_fallback and retry events.
3. Final plan: schedule (time ranges), budget split, checklist (owner +
   deadline), trust report with evidence, "First draft | Reviewed plan"
   toggle.
Apply every item under "UI" and "Design fixes" in SPEC.md (₹ glyph
font, no Sign in/Privacy/Terms/PDF, footer 2026, round "of 3",
Mastermind assigns, no duplicate draft box).

ENGINE AND DEPLOYMENT:
- Read the Phase A event types and /api/plan route first. The route
  streams newline-delimited JSON: handle records split across network
  chunks and several records arriving together. On timeout with a
  complete draft, show that draft with its Pending checks. If the
  connection ends before a terminal event, show "Connection
  interrupted" with Retry; a retry starts a fresh feed.
- Default GEMINI_MODEL to gemini-3.5-flash and GEMINI_FALLBACK_MODEL to
  gemini-3.8-flash. Keep env overrides and bounded retries. Ensure the
  effective primary and fallback are always different.
- Add a deterministic venue check plus a regression test for a missing
  venue line. An explicitly free venue may pass at ₹0. If campus use is
  assumed, show "Campus venue assumed free · confirm availability".
- Widen the function-length lint rule to all of src/ (replace the
  starter page). Commit the pending .gitignore .vercel line.
- Before the final redeploy, confirm GEMINI_API_KEY is set in Vercel
  production without printing it. After deploying, submit one event
  through the deployed UI and verify a live update appears before
  completion and the final plan renders. If production credentials are
  missing, report production verification as blocked.

UI ACCEPTANCE:
- The toggle and result headline show what actually changed: schedule,
  budget or checklist changes, or "Passed on first review". Use a
  ₹-over-budget message only when the event data supports it.
- Text labels on every status, keyboard-operable toggle, visible focus,
  screen-reader status for the feed. If Gemini fails, show a clear
  error with Retry, never fake data.

CONSTRAINTS: Use skills design-taste-frontend, web-design-guidelines,
21st:21st-ui-build, accessibility, vercel-react-best-practices,
playwright-cli, and image-to-code with the Stitch screenshots as
references. Same code-quality rules as Phase A. Append this prompt
verbatim to PROMPTS.md with an IST timestamp.
OUTPUT: Code, then a short report: files changed, skills applied, check
results, playwright-cli screenshots of all 3 screens at 375, 768 and
1440px (capture the live feed during a run), and the deployed smoke
test result.
DONE WHEN: lint, typecheck, tests and build pass; one real event runs
through the UI locally AND on the deployed Vercel URL; screenshots
match the Stitch direction. Commit, push and redeploy.
```

</details>

**Phase C · Quota resilience, broken-plan demo, README (11:28 IST).** The free Gemini quota is shared with the judges, so the final phase spends none of it and tests everything with mocks.

<details><summary>Read the prompt</summary>

```text
ROLE: You are a senior Next.js + TypeScript engineer finishing an
AI-judged hackathon submission.
CONTEXT: Phases A and B are done and deployed at
https://agent-trio-one.vercel.app. Repo:
https://github.com/atulmohank/agent-trio. SPEC.md is the source of
truth. This is Phase C, the final phase. The Gemini free tier allows
only ~20 requests per model per day, so judges' quota must be protected.

TASK:
1. Quota resilience: replace the 2-model setup with an ordered list of
   Gemini models already confirmed working for this project. On
   429/503/slow, move to the next model; keep the overall run deadline;
   stop with the clear "Planning stopped" + Retry message when the list
   is exhausted. Configurable via env. Unit-test the chain with mocks.
2. Wire "Try a broken plan" as specified in SPEC.md, through the real
   review loop, with its regression test (mocked).
3. README.md:
   - One-line pitch at the top.
   - Live link + "try it" steps near the top, and next to it a link
     "View a completed run · Recorded production run · 22 seconds"
     pointing to the production screenshots and repair trace.
   - 2–3 screenshots from docs/screenshots/prod (lead with the FAIL
     card, then the reviewed plan).
   - Problem-statement line → file mapping.
   - How the 3 agents work.
   - Links to the 3 runtime prompt files (inputs, job, output, handoff).
   - The real repair trace from the deployed run (₹54,500 first draft,
     ₹4,500 over → ₹47,000, all 12 checks passed, 2 rounds, 22 s).
   - How to run and test; tech stack; credits (Google Stitch, Gemini).
   - Accessibility claim worded exactly: "axe reported zero violations
     on the landing page."
4. "Key prompts" section in README: my 4–5 best build prompts from
   PROMPTS.md, quoted exactly, each with one line on why it was written
   that way. Do not rewrite or invent prompts.
5. Repo size: keep only the screenshots the README uses, compressed;
   remove the rest from the repo. Confirm git size (git count-objects
   -vH) is well under 20 MB.

LIVE CALLS: Make zero live Gemini calls or quota probes in Phase C.
Test model fallback and the broken-plan workflow with mocks only.
After redeploy, verify that the site and the sample evidence load (no
planning run). Cite the 22-second Phase B production run as the last
verified live result.

CONSTRAINTS: Same code-quality rules as before (files < 200 lines,
functions < 40 lines, no any, no console.log, Zod on inputs). Keep main
working at every push. Append this prompt verbatim to PROMPTS.md with
an IST timestamp.

OUTPUT: Short report: files changed, test results, repo size, and the
post-deploy check result.

DONE WHEN: lint, typecheck, tests and build pass; redeployed; the site
and README evidence load. Commit and push.
```

</details>

## Credits

UI direction designed in [Google Stitch](https://stitch.withgoogle.com) ("Marigold Night").
Plans generated by Google [Gemini](https://ai.google.dev) through the Google Gen AI SDK.
Built for the Agent Trio (AI Event Planner) hackathon problem statement.
