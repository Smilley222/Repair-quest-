# Architecture

Repair Quest is a set of static files. It has no server.

| Folder | Responsibility |
| --- | --- |
| `src/game` | Game rules: jobs, commands, parts, tools and progress. No interface code |
| `src/game/ui` | Game screens, drawings and sound |
| `src/schema` | Zod schemas and types for content and saved laptops |
| `src/content` | Laptop blueprints, sources, safety rules and the content check |
| `src/storage` | Saved laptops in IndexedDB, through Dexie |
| `src/ui` | Shared interface pieces |
| `src/screens` | One file per screen |

## Decisions

- **The game rules are one pure function.** `reduce` in `src/game/engine.ts` takes the job's state and an action and returns the next state. Tests play whole jobs without a browser.
- **Terminal output comes from the laptop's condition.** `sensors` runs hot because the fan is dirty, so cleaning it changes the next reading.
- **Progress stores facts, not totals.** Stars, commands and parts are saved, and XP is worked out from them. Two saved copies can then be merged without losing or doubling anything.

- **Blueprints and owned laptops are separate.** A blueprint describes a model and ships with the app. An owned laptop holds the user's own details and stays in the browser.
- **An owner's entry never replaces a documented fact.** Both are shown with their own label.
- **Content is checked at build time.** `npm run build` runs `tests/content.test.ts` first, so invalid content cannot be built.
- **Links use the URL hash.** The app then works on any static host without server rules.
- **The database is opened before it is queried.** Dexie live queries stay silent when storage is blocked, which would leave the page loading forever.
- **Starter laptops are added once**, when the database is first created. Removing one is permanent.
