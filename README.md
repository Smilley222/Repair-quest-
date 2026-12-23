# Repair Quest

Repair Quest is a game about running a laptop repair shop. You take a job, type real Linux commands to find the fault, open the laptop, inspect its parts and rub the dirt away with the right tool. Then you close it up and prove the fix in the terminal.

There are eight jobs, three stars to earn on each, five ranks and a notebook that fills with the commands and parts you have learned. "My laptops" keeps notes on real laptops you own.

The game simplifies how laptops look inside. It is not a repair manual. See [PROJECT_STATUS.md](PROJECT_STATUS.md) for what comes next.

## Run it

You need Node.js 22.12 or later.

```sh
npm install
npm run dev
```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app for development |
| `npm run build` | Checks types and content, then builds into `dist/` |
| `npm run build:page` | Builds the game as one HTML file in `dist-page/` |
| `npm test` | Runs the content and logic tests |
| `npm run test:e2e` | Runs the browser tests |

## Privacy

Everything you enter stays in your browser. There is no account and no server. When the game runs as a claude.ai page, progress is also saved with your account there. Fonts load from Google. Serial numbers are optional and hidden by default, and Windows product keys are refused.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Adding a job](docs/ADDING_A_JOB.md)
- [Device schema and adding a laptop](docs/DEVICE_SCHEMA.md)
- [Safety content](docs/SAFETY.md)
- [Testing](docs/TESTING.md)
- [Changelog](CHANGELOG.md)
