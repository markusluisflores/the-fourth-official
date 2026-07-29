"use client";

import { useEffect, useRef, useState } from "react";
import { AskEmptyState } from "@/components/AskEmptyState";
import { AskForm } from "@/components/AskForm";
import { CardBadge } from "@/components/CardBadge";
import { GlassBox } from "@/components/GlassBox";
import { HistoryList, type HistoryEntry } from "@/components/HistoryList";
import { LawPassages } from "@/components/LawPassages";
import { RemainingBadge } from "@/components/RemainingBadge";
import { RulingCard } from "@/components/RulingCard";
import { useAskStream } from "@/hooks/useAskStream";
import { REFUSED_MESSAGE, type AskState } from "@/lib/ask-stream";

const TERMINAL = ["completed", "refused", "failed", "failed_partial", "gated"] as const;

export default function AskPage() {
  const { state, ask } = useAskStream();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  // Q4: glass box opens on the first answer of the visit; after the user
  // touches the toggle, their preference wins for the rest of the visit.
  const [glassOpen, setGlassOpen] = useState(true);
  // Archive guard keyed on state *object identity*, not question text: a
  // partial-fail archive and a later successful retry of the same question
  // text are two distinct terminal AskState objects (the reducer's "submit"
  // case always spreads a fresh initialAskState), so this still archives
  // both instead of silently dropping the second one.
  const lastArchived = useRef<AskState | null>(null);
  const questionSectionRef = useRef<HTMLElement>(null);

  const busy = state.phase === "submitting" || state.phase === "streaming";
  const isTerminal = (TERMINAL as readonly string[]).includes(state.phase);

  // Q2: archive each finished Q&A into the visit history exactly once.
  useEffect(() => {
    if (!isTerminal) return;
    if (state.segments.length + state.chunks.length === 0) return;
    if (lastArchived.current === state) return;
    lastArchived.current = state;
    setHistory((h) => [{ question: state.question, state }, ...h]);
  }, [isTerminal, state]);

  // Move focus to the "You asked" section whenever a new question is
  // submitted, so clicking an example chip (which unmounts the button that
  // had focus) doesn't leave focus stranded on <body>. Keyed on
  // state.submitSeq — a counter incremented on every "submit" dispatch
  // regardless of question text — rather than state.question: React compares
  // deps by value, so keying on state.question alone silently skipped this
  // effect when a visitor resubmitted the exact same question text (e.g.
  // retrying after a rate_limited/request_failed outcome), since the string
  // was unchanged. submitSeq always changes on submit, so this fires once per
  // submission, including identical-text retries.
  useEffect(() => {
    if (state.phase !== "idle") questionSectionRef.current?.focus();
    // state.phase is read above but deliberately excluded below: phase and
    // submitSeq always change together on submit (the reducer's "submit"
    // case sets both in one dispatch), so keying only on state.submitSeq
    // already fires this once per new submission without re-running on later
    // phase transitions (submitting -> streaming -> completed) within that
    // same question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.submitSeq]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-6 py-8">
      <header className="flex items-baseline justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">The Fourth Official</h1>
          <p className="font-mono text-xs opacity-60">Laws of the Game 2025/26</p>
        </div>
        <RemainingBadge remaining={state.remaining} />
      </header>

      {state.phase === "idle" && <AskEmptyState onExampleClick={ask} />}

      <AskForm
        busy={busy}
        disabled={state.phase === "limited" && state.limitScope === "global"}
        onAsk={ask}
      />

      {state.phase !== "idle" && (
        // No aria-live here, unlike RulingCard's sibling section: this one
        // also receives programmatic focus (see the effect above), and
        // focus-based announcement plus aria-live on the same element
        // double-reads in some screen readers (confirmed live with Windows
        // Narrator). RulingCard's section never receives focus, so
        // aria-live is its only announcement path and isn't redundant there.
        <section ref={questionSectionRef} tabIndex={-1}>
          <h2 className="text-xs font-semibold uppercase tracking-widest opacity-60">You asked</h2>
          <p className="mt-2 text-sm opacity-80">{state.question}</p>
        </section>
      )}

      {state.phase === "limited" && <CardBadge kind="yellow" message={state.message ?? ""} />}
      {state.phase === "failed" && <CardBadge kind="red" message={state.message ?? ""} />}
      {state.phase === "refused" && <CardBadge kind="red" message={REFUSED_MESSAGE} />}
      {state.phase === "gated" && <p className="text-sm">{state.message}</p>}

      <RulingCard
        segments={state.segments}
        streaming={state.phase === "streaming"}
        instanceId="live"
      />
      {state.phase === "failed_partial" && (
        <CardBadge kind="red" message={`answer incomplete — ${state.message ?? ""}`} />
      )}
      <LawPassages passages={state.passages} instanceId="live" />
      <GlassBox
        chunks={state.chunks}
        citedDocumentIndexes={state.citedDocumentIndexes}
        maxSimilarity={state.maxSimilarity}
        open={glassOpen}
        onToggle={setGlassOpen}
      />

      <HistoryList entries={history} />
    </main>
  );
}
