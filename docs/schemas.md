# Project schemas

The shared TypeScript types for the murder mystery domain live in
[`src/schemas.ts`](./src/schemas.ts).

## Current models

- `Character`: a participant in the mystery.
- `Clue`: evidence that can support or contradict a theory.
- `Mystery`: the case, its characters, and its clues.

The models intentionally use plain TypeScript interfaces so they can be
serialized, validated, or adapted to a schema library later.
