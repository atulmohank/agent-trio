# SPEC — Agent Trio (AI Event Planner)

## Problem statement (verbatim)
Problem Statement: The Agent Trio (AI Event Planner)
Organising an event, whether it's a college fest, workshop or birthday party, means
deciding the schedule, splitting a limited budget and keeping track of many small tasks.
Doing this by hand takes time, and problems like overspending, clashing timings or
forgotten items often show up too late. A single AI can draft a plan quickly, but it may
not catch its own mistakes.
Your challenge is to build and deploy an AI Event Planner web app where the user enters
the event type, date, budget and number of guests, and three AI agents work as a team to
create a schedule, budget split and checklist:
- Mastermind: breaks the task into steps and assigns them
- Workhorse: completes each step
- Devil's Advocate: checks for mistakes and risks, and sends work back to be fixed
The goal is a plan that is practical, checked and ready to use.

## Judging (fully AI-evaluated, /100)
Creativity 20 · Problem-Solving 20 · Output Quality 20 · Prompt Clarity 15 ·
Accuracy & Relevance 15 · Presentation (README) 10.
The organiser said in the WhatsApp group that deploying on Google Cloud adds ~5 bonus
points (not in the written rubric).

## Deadline
Submit by ~1:00 PM IST; hard close 2:00 PM IST.

## Stack
Next.js + TypeScript, Gemini API server-side only, Zod validation, Vitest.
Deploy: Vercel (main target). Stretch: also deploy to Google Cloud Run for the bonus.

## Real app, no fake data
Every plan comes from real Gemini calls on the user's actual inputs. If Gemini fails
or times out, show a clear error with a Retry button. Never show hard-coded or fake
results as if they were generated.

## Agent flow (max 7 logical Gemini calls)
1. Mastermind (1 call): reads inputs, assigns all 3 tasks: schedule, budget, checklist.
2. Workhorse (1 call): returns ONE structured plan covering all 3.
3. Devil's Advocate: reviews the whole plan → "pass" or a list of specific issues.
4. Failing sections go back to Workhorse with the issue list; Workhorse revises only
   those; Devil's Advocate rechecks the assembled plan (a fix can create a new failure).
5. Max 3 review rounds + an overall run deadline + bounded retries on 429s.
   On timeout: return the latest complete draft, unresolved issues visible,
   unfinished checks marked Pending.
Each agent has its own runtime prompt file in src/lib/agents/prompts/.
Only Devil's Advocate can mark a repair Fixed.

## Plan output
- Schedule: activities with start AND end times.
- Budget: line items with quantity, unit price, line total; total vs limit.
  One structured quantity field per item, read by both budget and checklist.
  Keep price assumptions during repairs unless the revision explains the change.
- Checklist: every task has an owner role and a deadline
  (e.g. "Catering lead · confirm 150 meals · by 13 Feb"). Flag overdue preparation as
  "Act today" and keep the original due date. New tasks start unchecked.

## Code checks inside Devil's Advocate (not just AI opinion)
Complete sections · valid amounts (positive, or ₹0 only for items explicitly marked
free or donated) · budget total ≤ limit (exact equality passes) · positive durations ·
no schedule overlaps (adjacent slots allowed) · food and seating quantities ≥ guest
count, when the event requires them.
An AI pass cannot override a failed required code check. Recompute all required checks
against the latest assembled draft before awarding Checked.
Statuses: Passed / Failed / Warning / Pending, each with evidence
(e.g. "Passed · 150 meals for 150 guests"). "Checked" only when all required checks
pass. Infeasible plan → "Needs organizer decision" with the shortfall and a concrete
choice.

## Security and accessibility
Gemini key server-side only; validate the 4 inputs and all model responses with Zod.
Screen-reader status for the live feed; text labels on every status; keyboard-operable
controls; visible focus.

## UI (follow the 3 approved Stitch screens, "Marigold Night": dark, gold primary)
Screen 1 — Landing + form: headline "Three agents plan it. One of them tries to break
it." Subtext: "Get a schedule, budget split, and checklist for your event, then see
what changed during review." Pills: Mastermind · Assigns the work / Workhorse · Builds
the plan / Devil's Advocate · Checks and requests fixes (same wording in "How the trio
works"). 4 inputs, live allowance per guest, Start planning. Mobile: form right after
the headline. Add a "Try a broken plan" button.
Screen 2 — Agents at work: feed built from real workflow events. FAIL card with numbers
("₹54,000 planned · ₹50,000 limit · ₹4,000 over"); Workhorse "Revision submitted";
Devil's Advocate "Fixed" after recheck. Collapse the earlier breakdown once the revision
arrives. Round counter "of 3". Mastermind ASSIGNS (does not draft). Mobile: sidebar
condensed to one line. Show "you can leave this page" only if true.
Screen 3 — Final plan: "First draft | Reviewed plan" toggle under the title, e.g.
"₹4,000 over in the first draft → within budget after review"; "Passed on first review"
if nothing failed. Desktop: Schedule above Checklist (left), Budget split above Trust
report (right). Schedule shows time ranges.

## Design fixes vs the Stitch screens
- ₹ renders as a broken glyph → use a font with ₹ or a fallback font.
- Remove Sign in, Privacy, Terms, Download PDF. Share = working copy-link only.
- Footer year 2026.
- Remove the duplicate red "Single AI draft" box on screen 3 (the toggle replaces it).

## Standout demo: "Try a broken plan"
Labelled sample: 100 guests, only 80 chairs, ₹400 left, chairs ₹30 each.
Devil's Advocate catches the chair shortage → adding 20 chairs costs ₹600 →
₹200 overspend → Devil's Advocate catches that too and sends it back again.
Runs through the real review loop. The live feed reports the actual repair path.
The regression test uses a fixed intermediate draft to prove that adding 20 chairs
without another adjustment triggers the budget check.

## Tests (Vitest)
Exact-budget equality · empty sections · missing quantities · adjacent time slots ·
₹0 free items · a repair that introduces a new failure · an AI pass overridden by a
failed code check · a deadline that leaves checks Pending · the broken-plan fixture.

## Docs
README: one-line pitch, live link + how to try one event at the top, PS line → file
mapping, how the 3 agents work, links to the 3 runtime prompts (inputs, job, output,
handoff), one real repair trace, how to run, tests.
PROMPTS.md: my build prompts, verbatim, timestamped.

## Build phases
A) Agent loop + checks + tests  B) UI from Stitch + fixes  C) README, PROMPTS.md,
broken-plan demo. Cut first if short on time: the share link, then Cloud Run.
