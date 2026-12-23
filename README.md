# Repair Quest

Repair Quest teaches beginners to clean and maintain real laptops safely. It covers cleaning and maintenance only, not hardware repair.

Milestone 1 is built: laptop records, documented facts with their sources, and the safety rules. Missions, the component explorer and XP come in later milestones. See [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Run it

You need Node.js 22 or later.

```sh
npm install
npm run dev
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run build` | Checks types and content, then builds into `dist/` |
| `npm test` | Runs the content and logic tests |
| `npm run test:e2e` | Runs the browser tests |

## Privacy

Everything you enter stays in your browser. There is no account and no server. Serial numbers are optional and hidden by default, and Windows product keys are refused.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Device schema and adding a laptop](docs/DEVICE_SCHEMA.md)
- [Safety content](docs/SAFETY.md)
- [Testing](docs/TESTING.md)
- [Changelog](CHANGELOG.md)
