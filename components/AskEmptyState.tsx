const EXAMPLE_QUESTIONS = [
  "Can a keeper handle a back-pass?",
  "When is a throw-in awarded?",
  "What counts as denying a goal?",
];

export function AskEmptyState({ onExampleClick }: { onExampleClick: (question: string) => void }) {
  return (
    <section className="flex flex-col gap-3">
      <p className="text-sm leading-6 opacity-80">
        Ask any football rules question — every answer cites the exact law passage it&apos;s from.
      </p>
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xs font-semibold uppercase tracking-widest opacity-60">Try</h2>
        <ul className="flex flex-col gap-1.5">
          {EXAMPLE_QUESTIONS.map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => onExampleClick(q)}
                className="min-h-11 w-full cursor-pointer rounded-md border border-foreground/20 px-3 text-left text-sm outline-none hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent"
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
