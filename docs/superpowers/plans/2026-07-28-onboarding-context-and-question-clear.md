# Onboarding Context + Question Clear-on-Submit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give first-time visitors context on what the-fourth-official does
(gate + ask screens), and fix the ask form to clear on submit while showing
the live question as a label above the ruling.

**Architecture:** Purely presentational changes to three existing
components (`GateForm`, `AskForm`, `app/page.tsx`) plus one new
presentational component (`AskEmptyState`). No new state machine states,
no API/retrieval/generation changes — everything needed already exists on
`AskState` (`lib/ask-stream.ts`) or is trivial local component state.

**Tech Stack:** Next.js App Router, React, TypeScript strict mode,
Tailwind CSS. No new dependencies.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-28-onboarding-context-and-question-clear-design.md`
- No new icons/logos — wording only (spec §4.1).
- Onboarding block is scoped to `state.phase === "idle"` only — never a
  permanent header element (spec §4.2/§4.3/§6 self-review note: the
  reducer's `reset` action is never dispatched anywhere in the app, so
  `phase` never returns to `"idle"` after the first submit — checking
  `state.phase === "idle"` alone is sufficient, no `history.length` check
  needed).
- Example-chip click auto-submits immediately (spec §4.3, Decision Q4) —
  does not just fill the input.
- Question label renders for every non-idle phase, not just `"completed"`
  (spec §4.4, Decision Q5).
- No new automated tests — this project has no component-testing
  infrastructure and no existing component with real behavior has unit
  tests; verify manually in the dev server (spec §6). Every task below
  ends with a manual dev-server check instead of a test-runner step.
- Implementation must invoke the `frontend-design` skill before writing or
  styling any of these components (spec §5 / design-process handoff rule).
- All new interactive elements keep the project's existing `min-h-11`
  touch-target convention (see `AskForm.tsx`'s input/button, `GateForm.tsx`'s
  input/button, `HistoryList.tsx`'s row button).

---

### Task 1: Add football-explicit copy to the gate screen

**Files:**
- Modify: `components/GateForm.tsx:49`

**Interfaces:**
- Consumes: nothing new.
- Produces: nothing consumed by later tasks — fully independent of Tasks
  2-4.

- [ ] **Step 1: Update the body-copy paragraph**

In `components/GateForm.tsx`, replace line 49:

```tsx
      <p className="text-sm text-foreground/70">This is a private demo.</p>
```

with:

```tsx
      <p className="text-sm text-foreground/70">
        This is a private demo of an AI Q&A tool for football rules — every
        answer cites the exact law passage.
      </p>
```

- [ ] **Step 2: Manual verification**

Run `npm run dev`, open `/gate` in a browser. Confirm the new sentence
renders below the existing title/subtitle header, above the password
field, and reads as one flowing paragraph (not two visually separate
lines with a gap).

- [ ] **Step 3: Commit**

```bash
git add components/GateForm.tsx
git commit -m "feat: add football-explicit context to gate screen copy (#98)"
```

---

### Task 2: Clear AskForm's input on submit

**Files:**
- Modify: `components/AskForm.tsx:18-21`

**Interfaces:**
- Consumes: nothing new — uses the existing `onAsk` prop and local
  `question`/`setQuestion` state already in the file.
- Produces: nothing consumed by later tasks — fully independent of Tasks
  1, 3, 4.

- [ ] **Step 1: Update the submit handler**

In `components/AskForm.tsx`, replace lines 17-21:

```tsx
      onSubmit={(e) => {
        e.preventDefault();
        if (question.trim()) onAsk(question);
      }}
```

with:

```tsx
      onSubmit={(e) => {
        e.preventDefault();
        if (question.trim()) {
          onAsk(question);
          setQuestion("");
        }
      }}
```

- [ ] **Step 2: Manual verification**

Run `npm run dev`, open `/`, log in via `/gate` if needed. Type a question
into the input and submit. Confirm: the input box is empty immediately
after clicking "Ask" (not after the answer finishes streaming), and the
character counter reads `0/300`.

- [ ] **Step 3: Commit**

```bash
git add components/AskForm.tsx
git commit -m "fix: clear ask input immediately on submit (#99)"
```

---

### Task 3: Show the live question as a label above the ruling

**Files:**
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: `state.question: string` and `state.phase: AskPhase`, both
  already on `AskState` (`lib/ask-stream.ts:38-49`) — no new state.
- Produces: nothing consumed by later tasks. Task 4 also edits
  `app/page.tsx`, but a different region of the file (above the `<header>`
  vs. this task's insertion below the status badges) — no line-range
  overlap.

- [ ] **Step 1: Insert the question label**

In `app/page.tsx`, insert a new block immediately after the `gated`
message line and before `<RulingCard`:

```tsx
      {state.phase === "gated" && <p className="text-sm">{state.message}</p>}

      {state.phase !== "idle" && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-widest opacity-60">
            Your question
          </h2>
          <p className="mt-2 text-sm opacity-80">{state.question}</p>
        </section>
      )}

      <RulingCard
```

(Only the new `{state.phase !== "idle" && (...)}` block is new — the
surrounding `gated` line and `<RulingCard` opening tag already exist and
are shown here only to anchor the insertion point.)

- [ ] **Step 2: Manual verification**

Run `npm run dev`, open `/`. Ask a real question and confirm "YOUR
QUESTION" (uppercase via `tracking-widest`) appears above "THE RULING"
once the answer starts streaming, showing the exact text you typed. Ask a
question you expect to be refused (or one likely to be gated/rate-limited,
if easy to trigger) and confirm the label still appears for that outcome
too, not just a successful ruling.

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: show live question as a label above the ruling (#99)"
```

---

### Task 4: Add the ask-screen empty state (tagline + example questions)

**Files:**
- Create: `components/AskEmptyState.tsx`
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: the `ask: (question: string) => Promise<void>` function
  already returned by `useAskStream()` in `app/page.tsx` (`hooks/useAskStream.ts:9`).
  `AskEmptyState`'s `onExampleClick` prop is typed `(question: string) =>
  void`, matching how `AskForm`'s existing `onAsk` prop is already typed
  against the same `ask` function (TypeScript allows a `Promise<void>`-returning
  function to satisfy a `void`-returning prop type) — same pattern, not a
  new one.
- Produces: `AskEmptyState` component, exported as a named export
  `AskEmptyState`, taking `{ onExampleClick: (question: string) => void }`.
  Nothing later depends on this.

- [ ] **Step 1: Create the component**

Create `components/AskEmptyState.tsx`:

```tsx
const EXAMPLE_QUESTIONS = [
  "Can a keeper handle a back-pass?",
  "When is a throw-in awarded?",
  "What counts as denying a goal?",
];

export function AskEmptyState({
  onExampleClick,
}: {
  onExampleClick: (question: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm leading-6 opacity-80">
        Ask any football rules question — every answer cites the exact law
        passage it&apos;s from.
      </p>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xs font-semibold uppercase tracking-widest opacity-60">Try</h2>
        <ul className="flex flex-col gap-1.5">
          {EXAMPLE_QUESTIONS.map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => onExampleClick(q)}
                className="min-h-11 w-full rounded-md border border-foreground/20 px-3 text-left text-sm hover:border-accent hover:text-accent"
              >
                {q}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: Wire it into app/page.tsx**

In `app/page.tsx`, add the import alongside the other component imports
(alphabetical, matching the existing import order):

```tsx
import { AskEmptyState } from "@/components/AskEmptyState";
```

Then insert the conditional render between `</header>` and `<AskForm`:

```tsx
      </header>

      {state.phase === "idle" && <AskEmptyState onExampleClick={ask} />}

      <AskForm
```

- [ ] **Step 3: Manual verification**

Run `npm run dev`, open `/` fresh (clear cookies/hard refresh so no prior
question is in memory). Confirm the tagline and 3 example buttons render
above the input form. Click one example button and confirm: it submits
immediately (no need to press "Ask"), the tagline/examples block
disappears as soon as submission starts (not after it finishes), and the
"YOUR QUESTION" label from Task 3 shows the clicked example's text.
Refresh the page and confirm the empty state reappears — the same
end-user effect as `glassOpen`'s existing per-visit reset, though the
mechanism differs (`glassOpen` is a user-togglable boolean; this is
`state.phase` resetting to `"idle"` on remount).

- [ ] **Step 4: Commit**

```bash
git add components/AskEmptyState.tsx app/page.tsx
git commit -m "feat: add ask-screen empty state with example questions (#98)"
```

---

## Final verification (after all 4 tasks)

- [ ] Run `npm run lint` and `npx tsc --noEmit` — both clean.
- [ ] Run `npm run build` — succeeds.
- [ ] Full manual walkthrough in the dev server, in order: `/gate` copy →
  fresh `/` empty state → click an example question → confirm input
  clears, empty state disappears, question label + ruling both appear →
  type and submit a second question → confirm input clears again and the
  label updates to the new question → check `HistoryList` still shows both
  questions correctly once archived.
- [ ] Invoke the `frontend-design` skill before considering any of the new
  JSX above "final" styling — the code in this plan is a functional
  starting point, not pre-approved visual polish.
