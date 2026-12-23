# Project status

**Stage:** Milestone 1 built and awaiting review. Milestone 2 has not been approved.

**Next action:** Review Milestone 1, then approve or change Milestone 2.

## Milestones

- [x] 1. Foundation: schema, device registry, design system
- [ ] 2. Laptop blueprints: components, diagrams, explorer
- [ ] 3. Mission engine: safety gates, quizzes, Level 1 and 2 missions
- [ ] 4. Gamification: XP, levels, achievements, review
- [ ] 5. Maintenance records: log, photos, report, backup
- [ ] 6. Testing and polish: Level 3 to 5 content where sources allow

## Approved decisions (23 December 2026)

- Private repository, static app, no accounts and no server.
- The T420 fan is not removed. It is taught on screen only.
- The Dell and Acer get exterior missions only until their exact models are known. Internal practice uses a labelled generic laptop.
- All illustrations are drawn for this app.
- Deployment needs separate approval.

## Approved dependencies

React, React DOM, React Router, Zod and Dexie. For development: Vite with its React plugin, vite-plugin-pwa, TypeScript, React types, Vitest, Playwright and axe.

## Information needed

- The exact Dell Latitude model.
- The exact Acer Nitro 5 model.
- Whether the T420 has integrated or discrete graphics.
- The T420 manual from section 1130 onwards, especially fan section 1170 (p. 101).

## Known issues

- `npm audit` reports moderate advisories in `glob`, used by vite-plugin-pwa during builds. The shipped packages have none.
- There is no backup yet, so clearing browser data removes saved laptops. Backup is in Milestone 5.
- Tested in Chromium only.

## Research sources

Every source, with its edition and date checked, is in `src/content/sources.ts`.
