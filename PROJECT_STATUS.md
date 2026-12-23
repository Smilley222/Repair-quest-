# Project status

**Stage:** Playable game, version 0.3.0, awaiting feedback.

**Next action:** Play it, then choose what to add.

## Direction change (23 December 2026)

The owner relaxed the accuracy requirement and asked for a game: clean laptops, inspect parts and learn terminal commands. The game replaces the original six-milestone plan. Commands stay real, but laptop insides are simplified.

## Ideas for later

- More jobs and commands.
- A free-play bench with random faults.
- Tool upgrades to buy with earnings.

## Approved decisions (23 December 2026)

- Static app, no accounts and no server.
- All illustrations are drawn for this app.
- Deployment needs separate approval.

## Approved dependencies

React, React DOM, React Router, Zod and Dexie. For development: Vite with its React plugin, vite-plugin-pwa, TypeScript, React types, Vitest, Playwright and axe.

## Known issues

- `npm audit` reports moderate advisories in `glob`, used by vite-plugin-pwa during builds. The shipped packages have none.
- There is no backup, so clearing browser data removes the records in "My laptops".
- Leaving a job loses its progress. Finished jobs are saved.
- Tested in Chromium only, not on a real phone.

## Research sources

Every source, with its edition and date checked, is in `src/content/sources.ts`.
