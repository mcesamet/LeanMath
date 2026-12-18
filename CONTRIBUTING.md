# Contributing to LeanMath

Create a branch from main and use a pull request for review. Keep local workspace files and credentials outside the tracked tree. See [testing](docs/testing.md) for the exact commands.

## Adding a probability model

1. State the sample space, units, domain and independence assumptions. Give a hand-checkable example and at least one boundary case.
2. Define a specification and the rewritten expression in `Project/LeanMath/Engine.lean`. Prove the equality and relevant bounds for the valid domain. If additional Mathlib imports are needed, add them to the engine Dockerfile cache list.
3. Extend the catalog and numerical checks in `studio/lib/models.ts`. Append a new model identifier to keep saved project indices stable. Update parameter validation, comparison, the rewrite description and Lean generation in `studio/lib/algorithm.ts`.
4. Pass only validated numeric parameters and fixed operations to the generator. Keep free text, notes and names out of Lean source.
5. Update the editor, plot, reference link, invalid-input handling and accessible labels. Test keyboard navigation, narrow screens and the proof record after an edit.
6. Add analytical fixtures and failure cases in `studio/tests`, a Lean case in `engine/smoke.mjs` and a browser case when the workflow changes.

## Review checklist

- [ ] Claims match the generated theorem, including assumptions and numeric limits.
- [ ] The proof compiles without placeholders or extra axioms.
- [ ] Optimization claims distinguish algebraic cost from measured performance.
- [ ] Tests cover ordinary inputs, boundaries and at least one rejected case.
- [ ] Documentation and example results reflect the changed behavior.
- [ ] Diffs contain no local datasets, generated proof history or toolchain files.
