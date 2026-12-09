# PROMPTS.md — build prompts, verbatim

Every prompt used to build Agent Trio, in order, with the time it was given (IST).

---

## 2026-12-09 10:28 IST — Phase A: agent engine and checks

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

## 2026-12-09 11:11 IST — Phase B: UI from Stitch, wired to the live stream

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

## 2026-12-09 11:33 IST — Phase C: quota resilience, broken-plan demo, README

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
