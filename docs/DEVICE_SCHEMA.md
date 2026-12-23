# Device schema

The schema is `src/schema/index.ts`. This page explains the rules behind it.

## Facts

Every specification is a fact with a value, a status and its sources.

| Status | Meaning | Rule |
| --- | --- | --- |
| `verified` | Documented and checked on the actual laptop | Needs a source |
| `manufacturer` | Stated in official documentation | Needs a source |
| `user` | Reported by the owner | |
| `assumption` | Likely, not proven | Say in the note how to confirm it |
| `needed` | Unknown | The value must be `null` |

Never fill a gap with a guess. Leave it as `needed`.

## Add a laptop model

1. Add each document to `src/content/sources.ts`, with its edition and the date you checked it.
2. Copy a file in `src/content/blueprints/` and fill in only what the sources state. Put page numbers in the note.
3. Add the blueprint to the list in `src/content/index.ts`.
4. Run `npm test`.

Do not reuse another model's instructions, even within the same product family.

## Procedures

A `model-specific` procedure must name what it applies to, and every step needs a source. Anything else is `general` and must be presented as general guidance.

## Saved laptops

`ownedLaptopSchema` describes what the user saves. A change to its shape needs a new Dexie version with an upgrade step in `src/storage/laptops.ts`.
