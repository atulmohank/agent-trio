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
