# PROMPTS.md — build prompts, verbatim

Every prompt I used to build Agent Trio, in time order, copied verbatim. Times are IST.

## Planning phase (separate planning chat)

Some prompts were drafted with help from an AI planning assistant and reviewed, edited and sent by me.

---
## PROMPT #1 - Understand the problem statement (9:20 AM IST)

ROLE: You are a product thinker helping me in a 4-hour hackathon (PromptWars x Syntax Squad). I build by vibe coding, not hand-coding.
CONTEXT: The attached image is the official problem statement.
TASK:
1. First, write out the problem statement word for word from the image, so I can confirm nothing is missed.
2. Then list every hard requirement in it as a checklist (inputs, agents, outputs, "build and deploy", etc.).
3. Explain in plain English how the 3 agents should hand work to each other, what "sends work back to be fixed" should look like in practice, and 3 real mistakes the Devil's Advocate should catch.
OUTPUT: Short bullets, under 250 words total (excluding the transcript). Then ask me 3 quick questions to check I understood.
DONE WHEN: I understand the agent loop and have a requirements checklist to build against.

Outcome: Full problem statement transcript, an 8-item requirements checklist, the agent hand-off loop (capped at 2–3 rounds), 3 mistakes (overspend, timing clash, guest count mismatch), and 3 check questions, all answered correctly.

---
## PROMPT #3 - Stand out + UI design preview (9:34 AM IST)

PROMPT #3 – STAND OUT + UI DESIGN PREVIEW (don't write any code yet)
ROLE: You are a product designer for a hackathon demo that must look visually stunning but be buildable in ~2.5 hours.
CONTEXT: SPEC.md as agreed (already includes the live agent feed, visible v1 → v2 fix rounds, code-based checks, warnings). ~170 other teams are building this same problem. Google Stitch is connected. Codex is connected to Blender and can make image assets.
TASK:
1. Suggest 3 extra features that would make my version clearly different from other teams, each buildable in under 20 minutes (e.g. a "what if" button that changes the budget and the agents re-plan live, a final "Checked by Devil's Advocate" score, a one-tap share/export of the plan). Say which ones most teams will NOT have. Recommend the best 1–2.
2. Briefly describe the screen flow: what the user sees when the app opens, the input form (4 inputs), the "agents at work" screen, and the final plan (schedule, budget split, checklist, warnings).
3. Using Google Stitch, generate 2 clearly different style options for ONE screen only: the "agents at work" screen (live feed of the 3 agents, showing Devil's Advocate flagging a problem and the fixed v2 appearing). E.g. one dark and futuristic, one bright and friendly.
4. Give each option a one-line description and why it stands out.
5. List up to 4 assets Codex + Blender could make (e.g. agent avatars).
6. Recommend any skills for this UI stage.
DONE WHEN: I can see the features and both designs. Wait for me to pick before adding anything to SPEC.md or writing code.

Outcome: 3 features (recommended: the trust score card and the "what if" re-plan), the screen flow, 2 style options drawn in chat, 4 asset ideas, and a skills list.

---
## Request for a Stitch prompt (9:40 AM IST)

Write me a ready-to-paste prompt for Claude Code that uses Google Stitch to generate a PREVIEW of the UI only (no app code yet). The prompt must ask Stitch for 3 full-page, visually rich screens in a dark, premium style:
1. Landing + input form (event type, date, budget, guests)
2. "Agents at work": chat-style feed with 3 agent avatars; Devil's Advocate messages show a red FAIL card with real numbers, fixes show a green "v2 FIXED" card
3. Final plan: schedule, budget split, checklist, a "Checked by Devil's Advocate" trust card, and a toggle switching between "Single AI draft" (mistakes in red) and "Agent Trio plan" (fixed, in green)
Use the example: college fest, ₹50,000, 150 guests. Claude Code should show me the Stitch screens and stop, waiting for my approval.

Outcome: The planning chat drafted the Stitch preview prompt, which I then sent in Claude Code.

---
## Update SPEC.md (10:04 AM IST)

Attached: the 3 Google Stitch screens (approved design direction) and Codex's review. Update SPEC.md to include:
1. Codex's review, all of it, with "Try a broken plan" replacing the "Delay 15 min" stretch feature.
2. These extra design fixes:
   - ₹ shows as a broken glyph — use a font with ₹ or a fallback font
   - Remove Sign in, Privacy, Terms and Download PDF (no dead or fake features); keep Share only as a working copy-link
   - Footer year 2026
   - Max 3 rounds (screen says "2 of 2"); Mastermind assigns, not drafts
   - Screen 3: keep the toggle, remove the duplicate red draft box
3. Build order in 3 phases:
   A) agent loop + checks + tests
   B) UI from the Stitch screens with all fixes
   C) README, prompt docs, broken-plan demo
   Cut first if short on time: checklist owner/deadline extras.
Show me the updated SPEC.md section list when done.

Outcome: The planning chat couldn't reach the repo, so the full SPEC.md was then written and pushed from Claude Code (commit 45cc446).
---

## Build phase (Claude Code)

Sent in Claude Code, in order. Times are when each prompt was sent. One-word replies ("done") are left out; anything that looks like a key is masked.

---

### 2026-12-09 09:44 IST — Stitch UI preview (design only)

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

---

### 2026-12-09 10:05 IST — Create the repo, scaffold and deploy

```text
create it now:
1. New folder D:\agent-trio, scaffold Next.js + TypeScript there.
2. Write SPEC.md in it with all the updates above.
3. gh repo create agent-trio --public, single branch main, push.
4. Deploy the bare app to Vercel and give me the live URL.
Use the 1 PM close for timing.
```

---

### 2026-12-09 10:09 IST — Answers: SPEC.md placeholder and timing

```text
SPEC.md: Placeholder for now

Timing:
Submissions close at 2:00 PM today (organiser confirmed in WhatsApp).
Plan to submit by about 1:00 PM; hard deadline 2:00 PM.
Leave the sample schedule unchanged.
```

---

### 2026-12-09 10:14 IST — Replace SPEC.md with the full spec

```text
Replace SPEC.md with exactly this text, then commit and push:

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
```

---

### 2026-12-09 10:17 IST — Phase A: agent engine and checks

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

---

### 2026-12-09 10:35 IST — Gemini key: create .env.local

```text
Create D:\agent-trio\.env.local containing only the line
GEMINI_API_KEY=
(empty value) and wait. I'll paste the key into the file myself and
tell you when it's done.
```

---

### 2026-12-09 10:53 IST — Phase B: UI from Stitch, wired to the live stream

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

---

### 2026-12-09 11:19 IST — Vercel key set: redeploy, smoke test, full-stop fix

```text
GEMINI_API_KEY is now set in Vercel Production. Redeploy, then run the
deployed smoke test once the Gemini quota allows. Also fix the missing
full stop in the error text ("configured. Retry starts…").
```

---

### 2026-12-09 11:28 IST — Phase C: quota resilience, broken-plan demo, README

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

---

### 2026-12-09 11:42 IST — Complete the prompt log

```text
Update PROMPTS.md so it is the complete, honest log of my prompts.
Do not rewrite, shorten or "improve" any prompt — copy them verbatim.

1. Add a "Planning phase (separate planning chat)" section at the TOP
   of PROMPTS.md with exactly these prompts and outcomes:

---
## PROMPT #1 - Understand the problem statement (9:20 AM IST)

ROLE: You are a product thinker helping me in a 4-hour hackathon (PromptWars x Syntax Squad). I build by vibe coding, not hand-coding.
CONTEXT: The attached image is the official problem statement.
TASK:
1. First, write out the problem statement word for word from the image, so I can confirm nothing is missed.
2. Then list every hard requirement in it as a checklist (inputs, agents, outputs, "build and deploy", etc.).
3. Explain in plain English how the 3 agents should hand work to each other, what "sends work back to be fixed" should look like in practice, and 3 real mistakes the Devil's Advocate should catch.
OUTPUT: Short bullets, under 250 words total (excluding the transcript). Then ask me 3 quick questions to check I understood.
DONE WHEN: I understand the agent loop and have a requirements checklist to build against.

Outcome: Full problem statement transcript, an 8-item requirements checklist, the agent hand-off loop (capped at 2–3 rounds), 3 mistakes (overspend, timing clash, guest count mismatch), and 3 check questions, all answered correctly.

---
## PROMPT #3 - Stand out + UI design preview (9:34 AM IST)

PROMPT #3 – STAND OUT + UI DESIGN PREVIEW (don't write any code yet)
ROLE: You are a product designer for a hackathon demo that must look visually stunning but be buildable in ~2.5 hours.
CONTEXT: SPEC.md as agreed (already includes the live agent feed, visible v1 → v2 fix rounds, code-based checks, warnings). ~170 other teams are building this same problem. Google Stitch is connected. Codex is connected to Blender and can make image assets.
TASK:
1. Suggest 3 extra features that would make my version clearly different from other teams, each buildable in under 20 minutes (e.g. a "what if" button that changes the budget and the agents re-plan live, a final "Checked by Devil's Advocate" score, a one-tap share/export of the plan). Say which ones most teams will NOT have. Recommend the best 1–2.
2. Briefly describe the screen flow: what the user sees when the app opens, the input form (4 inputs), the "agents at work" screen, and the final plan (schedule, budget split, checklist, warnings).
3. Using Google Stitch, generate 2 clearly different style options for ONE screen only: the "agents at work" screen (live feed of the 3 agents, showing Devil's Advocate flagging a problem and the fixed v2 appearing). E.g. one dark and futuristic, one bright and friendly.
4. Give each option a one-line description and why it stands out.
5. List up to 4 assets Codex + Blender could make (e.g. agent avatars).
6. Recommend any skills for this UI stage.
DONE WHEN: I can see the features and both designs. Wait for me to pick before adding anything to SPEC.md or writing code.

Outcome: 3 features (recommended: the trust score card and the "what if" re-plan), the screen flow, 2 style options drawn in chat, 4 asset ideas, and a skills list.

---
## Request for a Stitch prompt (9:40 AM IST)

Write me a ready-to-paste prompt for Claude Code that uses Google Stitch to generate a PREVIEW of the UI only (no app code yet). The prompt must ask Stitch for 3 full-page, visually rich screens in a dark, premium style:
1. Landing + input form (event type, date, budget, guests)
2. "Agents at work": chat-style feed with 3 agent avatars; Devil's Advocate messages show a red FAIL card with real numbers, fixes show a green "v2 FIXED" card
3. Final plan: schedule, budget split, checklist, a "Checked by Devil's Advocate" trust card, and a toggle switching between "Single AI draft" (mistakes in red) and "Agent Trio plan" (fixed, in green)
Use the example: college fest, ₹50,000, 150 guests. Claude Code should show me the Stitch screens and stop, waiting for my approval.

Outcome: The planning chat drafted the Stitch preview prompt, which I then sent in Claude Code.

---
## Update SPEC.md (10:04 AM IST)

Attached: the 3 Google Stitch screens (approved design direction) and Codex's review. Update SPEC.md to include:
1. Codex's review, all of it, with "Try a broken plan" replacing the "Delay 15 min" stretch feature.
2. These extra design fixes:
   - ₹ shows as a broken glyph — use a font with ₹ or a fallback font
   - Remove Sign in, Privacy, Terms and Download PDF (no dead or fake features); keep Share only as a working copy-link
   - Footer year 2026
   - Max 3 rounds (screen says "2 of 2"); Mastermind assigns, not drafts
   - Screen 3: keep the toggle, remove the duplicate red draft box
3. Build order in 3 phases:
   A) agent loop + checks + tests
   B) UI from the Stitch screens with all fixes
   C) README, prompt docs, broken-plan demo
   Cut first if short on time: checklist owner/deadline extras.
Show me the updated SPEC.md section list when done.

Outcome: The planning chat couldn't reach the repo, so the full SPEC.md was then written and pushed from Claude Code (commit 45cc446).
---

2. Add a short note under that heading: "Some prompts were drafted
   with help from an AI planning assistant and reviewed, edited and
   sent by me."

3. Then add ALL my other prompts from THIS Claude Code session that
   are not yet in PROMPTS.md, verbatim, in time order with IST
   timestamps: the Stitch UI preview prompt, the repo/scaffold prompt,
   the SPEC.md replacement instruction and its 5 edits, the Gemini key
   / .env.local instructions, the speed (Flash model) instruction, the
   full-stop fix, and any other main prompts. Skip one-word replies
   ("yes", "go"). Mask anything that looks like a key.

4. Update the README "Key prompts" section to quote the best 4–5 WHOLE
   prompts (verbatim), each with one line on why it was written that
   way.

5. Run lint and the build, then commit and push. No Gemini calls.
```

---

### 2026-12-09 12:24 IST — Final fix plan: verdict matrix, issue count, budget, accessibility, CI

```text
ROLE: Builder applying a reviewed fix plan before the final hackathon submission (last attempt).
CONTEXT: Read SPEC.md, README.md, PROMPTS.md first. Submission 1 scored 96.62 (Code Quality 88, Testing 96, Accessibility 98, Security/Efficiency/Problem Alignment 100). An AI grader reads the repo. A Codex read-only review found the issues below. Goal: raise Code Quality, Testing, Accessibility without touching what scores 100.

TASK — commit locally after each green batch; push once at the end:
Batch A (repo hygiene, zero runtime risk):
 1. Add .github/workflows/ci.yml: npm ci, lint (max-warnings 0), typecheck, test, coverage, build. Mocked tests only, no secrets.
 2. Add a coverage provider matching the installed Vitest version and a "test:coverage" script.
 3. Add .env.example: placeholder GEMINI_API_KEY; leave GEMINI_MODELS blank with any example override only in a comment (a placeholder value would replace the working default chain). Add a !.env.example exception in .gitignore.
 4. Make fixedIssues, checkContext, decisionFor module-private. Move the 5000-guest cap into one shared constant used by GuestStepper and the input schema. Rename check "Venue booked" to "Venue included" (update tests).
 5. Update vitest config: include tests/**/*.test.tsx, use jsdom only for component tests, keep engine and route tests in Node. Verify new test files appear by name in the test output.
Batch B (real bugs, tests first):
 6. Verdict matrix — write tests first: explicit fail with no issues, pass with advisory suggestions only, pass with a blocking issue, AI pass with a failed deterministic check. Assert the combiner result AND the final workflow outcome. Then fix run-checks.ts: an explicit fail never yields Checked; a pass with advisories keeps the suggestions as advisory evidence for the organizer; a contradictory response ends with a clear explanation; a failed deterministic check always blocks Checked. Keep all existing deterministic safeguards.
 7. Issue count: count real issue records once, reuse in ReviewCard, ProgressCard, FeedItems. Only a real sent_back event announces a handoff. Test: one blocking AI issue shows as one problem.
 8. Budget: one shared budget assessment used by the check, BudgetCard, BudgetTable and summary. If any quantity is missing, show "Known subtotal" / "Total pending quantity", never "Within budget". Keep the wire format. Add a render test.
 9. Accessibility: set aria-describedby only when the target element exists (PlanForm, GuestStepper, Field); test initial, invalid and corrected states. With a mocked stream, test that completion moves focus to the final heading and announces the outcome, while ordinary feed updates leave focus in place.
 10. React Testing Library tests for the form submit and the draft/reviewed toggle.
Batch C (only if time allows):
 11. JSDoc for exported functions with meaningful contracts, starting with buildResult (document its precondition; replace the `as Plan` cast with a proper guard). Skip routine component comments.

CONSTRAINTS: Do NOT do: paise refactor, stale-issue reconciliation across revisions, NDJSON stream rewrite, Playwright, a repo-wide Prettier reformat, checklist persistence. No changes to the Gemini model chain, timeouts, prompts, deploy config or the 3-screen design. Zero live Gemini calls. Before pushing: lint with zero warnings, typecheck, all tests, coverage and the production build must pass. If time gets tight, cut JSDoc first, never the verdict fix. Log this prompt verbatim in PROMPTS.md.
OUTPUT: Per batch: what changed, files touched, the new test count, measured coverage, anything skipped and why.
DONE WHEN: Pushed to main once, CI passes on GitHub, Vercel deploy is live, and the landing page loads.
```

---

### 2026-12-09 12:47 IST — Final polish: budget wording, review messages, focus, truthful fixtures

```text
ROLE: Builder finishing a final, time-boxed polish round. Hard stop 1:15 PM IST.
CONTEXT: main is at beb4aba (CI green, Codex-approved). Codex re-review marked two items partly fixed. If anything below isn't green by 1:15, stop and push nothing.
TASK:
 1. Budget wording everywhere: the feed title (FeedItems.tsx), the announcement (announce.ts) and the draft comparison (summary.ts) must use the shared budget assessment. When a total is unknown, say "Known subtotal" and suppress the numeric "A → B" comparison. Extend the existing ₹46,500 fixture in budget-view.test.tsx to assert all three strings.
 2. Review messages: an explicit fail with no named issues says "Review did not pass" plus the evidence, not "found 0 problems". Handle the incomplete state explicitly so the headline never says "Review found issues" before the AI has returned a verdict.
 3. Focus and announcements: move focus to the screen heading when a run starts and when returning from the result to the feed. A stopped run is announced once: keep the alert, and don't also send it to the polite status region. Add tests.
 4. Make the repair fixtures truthful: in verdict-matrix.test.ts and issue-count.test.tsx, the "Added setup" repair adds a real non-overlapping setup slot; assert that it survives in the final plan.
CONSTRAINTS: No engine/workflow-state changes, no stale-issue reconciliation, no new dependencies, don't touch package devDependencies, no Gemini model chain/prompt/deploy changes. Zero live Gemini calls. Lint (zero warnings), typecheck, all tests, coverage and build must pass before the single push. Log this prompt verbatim in PROMPTS.md.
OUTPUT: What changed, the new test count and coverage, anything skipped.
DONE WHEN: Pushed once, CI green on GitHub, Vercel live, landing page loads.
```
