# Adding a job

Add an entry to `src/game/jobs.ts`.

1. `needs` lists the commands that reveal the fault, in a sensible order, with the clue each one gives.
2. `dirty` lists the dirty parts and the kind of dirt. The commands in `src/game/commands.ts` read this to decide what they print.
3. `culprit` is the part to blame, and `because` explains it.
4. `clues` are five hints, from vague to nearly giving it away. They must not name the part.
5. `verify` lists the commands that prove the fix.
6. `coach` sets the help: `full` shows commands, `goal` shows only the aim, and `none` shows nothing.

Run `npm test`. It plays every job by following the coach and fails if a job cannot be finished with three stars.

A new command needs an entry in `commandInfo` and in `programs`. Use a real command and keep its output close to the real thing.
