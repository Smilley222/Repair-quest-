# Testing

`npm test` checks the content rules and laptop logic.

`npm run test:e2e` builds the app and tests it in Chromium at phone, tablet and desktop sizes. Install the browser once with `npx playwright install chromium`, or set `CHROMIUM_PATH` to one you already have.

The browser tests cover:

- adding, editing, reloading and removing laptops
- accessibility (axe) and sideways overflow on every screen, in both themes
- required warnings, refused product keys, blocked storage and offline use

They do not cover Safari, Firefox, a real phone or a screen reader. Check those by hand.
