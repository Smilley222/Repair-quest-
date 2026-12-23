# Architecture

Repair Quest is a set of static files. It has no server.

| Folder | Responsibility |
| --- | --- |
| `src/schema` | Zod schemas and types for content and saved laptops |
| `src/content` | Laptop blueprints, sources, safety rules and the content check |
| `src/storage` | Saved laptops in IndexedDB, through Dexie |
| `src/ui` | Shared interface pieces |
| `src/screens` | One file per screen |

## Decisions

- **Blueprints and owned laptops are separate.** A blueprint describes a model and ships with the app. An owned laptop holds the user's own details and stays in the browser.
- **An owner's entry never replaces a documented fact.** Both are shown with their own label.
- **Content is checked at build time.** `npm run build` runs `tests/content.test.ts` first, so invalid content cannot be built.
- **Links use the URL hash.** The app then works on any static host without server rules.
- **The database is opened before it is queried.** Dexie live queries stay silent when storage is blocked, which would leave the page loading forever.
- **Starter laptops are added once**, when the database is first created. Removing one is permanent.
