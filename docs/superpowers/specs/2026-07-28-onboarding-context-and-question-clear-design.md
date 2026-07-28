# Onboarding Context + Question Clear-on-Submit — Design Spec

**Date:** 2026-07-28 · **Status:** Draft (pending Markus review)
**Scope decision:** two small, related UI changes to the gate and ask screens —
adding first-time-visitor context, and fixing the ask form's post-submit
behavior. Bundled into one spec/plan/PR since both touch the same screens
and are low-risk copy/UI changes, not because they're logically dependent.
Traces to issues #98 (onboarding context) and #99 (form clear + question
label).

## 1. Problem

**Onboarding (#98):** `app/gate/page.tsx` and `app/page.tsx` show only the
app name ("The Fourth Official") and a terse subtitle ("Rulings from the
Laws of the Game" / "Laws of the Game 2025/26"). Neither screen says the
word "football" anywhere visible — the only place it appears is the
`<meta>` description in `app/layout.tsx`, which users never see. A
first-time visitor with no prior context could plausibly read the visible
copy and not know this is a football rules Q&A tool at all. This matters
structurally, not just cosmetically: `proxy.ts` only redirects
unauthenticated requests to `/gate` — once a session cookie exists, later
visits in the same session land directly on `/` and never see the gate
screen's copy. The ask screen has to carry its own context; it can't rely
on the gate screen having explained anything.

**Form behavior (#99):** `components/AskForm.tsx` keeps its local `question`
state after `onAsk` fires — the input never clears, so asking a second
question requires manually clearing the box first. Separately, nothing on
`app/page.tsx` labels which question the live `RulingCard` is currently
answering, even though `HistoryList` already shows this for every archived
entry once a visit's earlier questions are collapsed.

## 2. Goals / Non-goals

**Goals**
1. Make it unambiguous, without leaving the current screen, that this app
   answers football rules questions and cites the Laws of the Game — for a
   visitor who has never seen the app before and may land directly on
   either the gate or ask screen.
2. Lower the "what do I even ask" cold-start friction on the ask screen
   specifically, via example questions rather than more explanatory prose.
3. Fix `AskForm` to clear on submit, and show the live question as a label
   above the ruling, matching the pattern `HistoryList` already
   establishes for archived entries.

**Non-goals**
- No visual/iconographic branding (logo, football icon, card icons).
  Considered and rejected — see §4.1.
- No persistent onboarding chrome. The ask-screen tagline + examples are
  scoped to before the first question of a visit, not a permanent header
  element (§4.2).
- No change to `HistoryList`'s existing archived-entry display, or to any
  retrieval/generation logic. Purely presentational changes to the gate
  screen, the ask screen's empty state, and the live-answer state.

## 3. Consistency audit + platform research (summary)

Full detail from the design-process skill's audit surfaced during
brainstorming; recorded here for the record.

- **Established patterns:** single free-text input + one primary button
  (no chat thread/bubble UI); question-as-label already used by
  `HistoryList` for archived entries; uppercase wide-tracked micro-labels
  head every section ("THE RULING", "EARLIER THIS VISIT"); neither screen
  has any existing onboarding-copy pattern to extend — genuinely new
  territory, not a violation of an established "stay terse" pattern.
- **Platform research (ChatGPT, Claude.ai, Perplexity — closest comparables
  for a single-question-in/answer-out flow):** all three clear their input
  immediately on submit; all three echo the submitted question as a
  label/bubble above its answer; all three onboard via a short tagline +
  clickable example prompts on the empty/pre-question state specifically,
  not a permanent explainer.
- **ui-ux-pro-max:** confirmed "Empty States" guidance (show a helpful
  message + action, not a blank screen) supports adding the tagline +
  examples. Landing-page section-order patterns (`--domain landing`) were
  all hero/feature/CTA marketing shapes — explicitly rejected as importing
  a foreign "product landing page" identity into what is otherwise a
  terse, minimal utility tool (see the identity-conflict question in
  `consistency-audit`).

## 4. Design

### 4.1 Rejected: visual/icon reinforcement

Considered adding a football icon or reusing `CardBadge`'s existing
red/yellow "card" visual motif next to the "The Fourth Official" header, as
a faster, non-textual signal that this is football-related. Rejected:

- `CardBadge`'s red/yellow cards already carry a specific meaning in this
  app — warning (yellow) / error (red). Reusing the same visual motif as
  header decoration risks a returning user's eye reading "something's
  wrong" at a glance, the opposite of the intended effect.
- The app currently has zero icons of any kind — purely typography-led.
  Introducing one for this would be a real departure from the established
  visual identity to solve a problem that explicit wording already solves
  more simply (see §4.2 — putting "football" directly in the tagline and
  gate copy closes the ambiguity without adding a new visual element or
  its accessibility/theming overhead).

### 4.2 Gate screen (`app/gate/page.tsx`)

Extend the existing one-line body copy ("This is a private demo.") with a
second sentence that names the domain explicitly:

```
┌───────────────────────────────┐
│      The Fourth Official       │
│   Rulings from the Laws of     │
│           the Game             │
│                                 │
│  This is a private demo of an  │
│  AI Q&A tool for football      │
│  rules — every answer cites    │
│  the exact law passage.        │
│                                 │
│  Password                      │
│  [__________________] [Enter]  │
└─────────────────────────────────┘
```

### 4.3 Ask screen empty state (`app/page.tsx`)

Before the first question of the visit, show a one-line tagline (naming
"football" explicitly) and 3 stacked, clickable example questions between
the header and the form:

```
┌─────────────────────────────────────────┐
│ The Fourth Official      [3 left today] │
│ Laws of the Game 2025/26                 │
│                                           │
│ Ask any football rules question — every  │
│ answer cites the exact law passage it's  │
│ from.                                     │
│                                           │
│ Try:                                     │
│  [ Can a keeper handle a back-pass? ]    │
│  [ When is a throw-in awarded?      ]    │
│  [ What counts as denying a goal?   ]    │
│                                           │
│ ┌───────────────────────────┐ ┌───────┐ │
│ │ Ask about the Laws...     │ │  Ask  │ │
│ └───────────────────────────┘ └───────┘ │
└─────────────────────────────────────────┘
```

- Clicking an example question **auto-submits it immediately**, calling
  `ask()` directly rather than going through `AskForm`'s own input state —
  the input box itself is never visibly filled (matches ChatGPT's
  starter-prompt behavior — fastest path to seeing the app actually work).
- Chips are **stacked**, not wrapped inline pills, for tap-target clarity.
  The larger vertical footprint this costs on mobile is judged acceptable
  because it's paid once, not persistently: the whole block (tagline +
  examples) is scoped to before the first question of the visit — the same
  "first answer of the visit" scoping `app/page.tsx` already uses for
  `glassOpen` — and disappears the instant there's an answer to show.
- The 3 example questions are hardcoded copy, not sourced from
  `evals/golden-questions.json` or `evals/compound-questions.json` — kept
  deliberately decoupled from the eval corpus, which changes independently
  and isn't curated for "good first example" framing.

### 4.4 Live question label + form clear-on-submit

`AskState.question` (`lib/ask-stream.ts:41`) already holds the live
question for an entire ask cycle — `useAskStream`'s `ask()` always
dispatches `{type: "submit", question}` before any other action, so
`state.question` is populated before any terminal or rate-limited state
can be reached (`hooks/useAskStream.ts:17`). No new state is needed:
`app/page.tsx` renders it directly.

```
┌─────────────────────────────────────────┐
│ The Fourth Official      [2 left today] │
│ ┌───────────────────────────┐ ┌───────┐ │
│ │ Ask about the Laws...     │ │  Ask  │ │  ← cleared immediately on submit
│ └───────────────────────────┘ └───────┘ │
│                                           │
│ YOUR QUESTION                            │
│ Can a keeper handle a back-pass?         │
│ ─────────────────────────────────        │
│ THE RULING                               │
│ No — a goalkeeper may not handle a       │
│ deliberate back-pass [1]. ...            │
└─────────────────────────────────────────┘
```

- "YOUR QUESTION" reuses the existing uppercase, wide-tracked micro-label
  style ("THE RULING", "EARLIER THIS VISIT").
- Rendered above `RulingCard` whenever `state.phase !== "idle"` — this
  covers every outcome (`completed`, `refused`, `failed`, `failed_partial`,
  `gated`, `limited`), consistent with how `HistoryList` already shows the
  question for archived entries regardless of outcome.
- `AskForm`'s local `question` input state clears immediately when `onAsk`
  fires (optimistic — does not wait for a response), resetting the
  character counter to `0/300` as a side effect of the same state change.

## 5. Components touched

- `components/GateForm.tsx` — one additional line of body copy, after the
  existing "This is a private demo." paragraph (`app/gate/page.tsx` itself
  only renders `<GateForm />` plus the title/subtitle header — the body
  copy lives inside the form component).
- `app/page.tsx` — new tagline + example-question block (rendered only
  when `state.phase === "idle"` — the reducer's `reset` action exists but
  is never dispatched anywhere in the app, so phase never returns to idle
  after the first submit; this hides the block the instant a question is
  submitted, not just once it's archived); new question label rendered
  above `RulingCard`.
- `components/AskForm.tsx` — clear local `question` state on submit; new
  `onExampleClick` (or equivalent) path that fills and immediately submits.
- No changes to `lib/ask-stream.ts`, `hooks/useAskStream.ts`,
  `components/HistoryList.tsx`, `components/RulingCard.tsx`, or any
  retrieval/generation/API code.

Implementation must invoke the `frontend-design` skill before writing or
styling these components, per this project's standing design-process
handoff rule (`ui-ux-pro-max` is research-time only).

## 6. Testing

No new automated tests. This project has no component-testing
infrastructure — `vitest.config.ts` only globs `tests/**/*.test.ts`, with
no jsdom/happy-dom environment and no `@testing-library/react` — and none
of the existing components with real behavior (`GateForm`, `HistoryList`,
`RulingCard`, `CardBadge`) have unit tests; only pure `.ts` logic
(`askReducer`, `lib/` functions) gets Vitest coverage. Nothing in this
feature introduces new pure logic worth extracting — the two new
conditionals (`state.phase === "idle"` for the empty state, `state.phase
!== "idle"` for the question label) are trivial and read directly in JSX.
Consistent with existing project convention, verification is manual
click-testing in the dev server per global CLAUDE.md's UI-testing
instruction:

- Gate screen copy renders correctly.
- Ask-screen empty state shows the tagline + 3 example chips; clicking a
  chip fills and auto-submits.
- The empty-state block disappears the instant a question is submitted
  (not just once it's archived).
- `AskForm`'s input clears immediately on submit, across all entry paths
  (typed question, example-chip click).
- The "YOUR QUESTION" label appears above `RulingCard` for a normal
  ruling, a refusal, a rate-limited response, and a gated response.

## Decisions

| Question | Chosen | Why | Tradeoff accepted |
|---|---|---|---|
| Q1 — visual reinforcement (logo/card icon) vs. wording only | Wording only — add "football" to gate + tagline copy | Closes the ambiguity directly; avoids semantic clash with `CardBadge`'s existing red/yellow warning/error motif and avoids introducing the app's first icon | None meaningful — no icon polish added, but none was needed |
| Q2 — onboarding format: paragraph explainer vs. tagline + example questions | Tagline + 3 example questions | Matches ChatGPT/Claude.ai/Perplexity convention; examples double as explanation and reduce cold-start input friction | Slightly more UI than a single sentence would be |
| Q3 — example-chip layout: stacked vs. wrapped inline pills | Stacked | Better tap-target clarity on mobile | Larger vertical footprint before the first question — accepted because it's shown only once per visit |
| Q4 — example-chip click behavior: fill-only vs. auto-submit | Auto-submit | Fastest path to demonstrating the app works, matches ChatGPT's starter-prompt pattern | User can't edit the example before sending (must ask a follow-up separately if they wanted a variant) |
| Q5 — question label scope: success-only vs. every outcome | Every outcome (refused/failed/gated/limited too) | Consistent with `HistoryList`'s existing treatment of archived entries | None |
| Q6 — onboarding persistence: permanent header element vs. first-visit-only | First-visit-only (same scoping as existing `glassOpen`) | Avoids permanent clutter; the block has done its job once a question's been asked | None |
