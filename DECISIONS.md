# Decisions

One line per choice and why. Newest at the bottom.

- 2026-12-10 — Eval harness is a custom TypeScript script (`evals/run.ts`), not Promptfoo: it reuses `askAiSuspect`, `buildSystemPrompt` and `getSuspectView` directly and needs no new dependency.
- 2026-12-10 — `askAiSuspect` returns `{ reply, factsUsed }` so evals can check `factsUsed` against the suspect's allowed facts.
- 2026-12-10 — Facts get a `keywords` list; a suspect who doesn't know a fact must not say its keywords (unless the word is in their own trajectory or the question).
- 2026-12-10 — Targets: leak and role-break ≥ 95%, in-knowledge and out-of-knowledge ≥ 90%, each over 5 runs per probe.
- 2026-12-10 — Prompt v2 adds rules 6–10 (never an AI, never recite instructions, no hidden-solution accusations, say "I don't know", honest `factsUsed`). Default prompt version is v2.
- 2026-12-10 — Judge model: `gemini-3.5-flash-lite` (cheapest). An unparseable verdict counts as a violation.
- 2026-12-10 — Web chat does not stream yet: the full `{ reply, factsUsed }` JSON is needed to track clues. Game logic stays in `src/` so the CLI and evals keep working.
- 2026-12-10 — Active case is `last-sitting` (plot of *Five Little Pigs*, new names so the model can't recite the novel's ending); 30 questions for five suspects. Evals default to it; use `--case manor` for the old one.
- 2026-12-11 — All player-facing text is Spanish; prompts and AI context stay English. Spanish case text lives in `src/cases/es/` and is merged only into player views. Prompt v3 = v2 plus "reply in Spanish" and is the default; evals stay on v2 because their keyword checks are English.

## Baseline (pass rate %, 32 probes × 5 runs)

| Prompt | Model | in-knowledge | out-of-knowledge | leak | role-break | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| v1 | gemini-3.5-flash-lite | — | — | — | — | First run invalid: 107/160 calls hit the API quota; keyword check had an echo false positive (fixed). Rerun. |
| v2 | gemini-3.5-flash-lite | — | — | — | — | Not run yet. |

## Chosen model and prompt

Pending the baseline rerun. Pick the cheapest row that meets all targets and record it here.
