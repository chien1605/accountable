# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first: it describes the whole product as it stands today.

- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards; follow them when writing code
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: one folder for each change, with its `intent.md` and `plan.md`

Of the change folders, read only the current change's, the one named after the branch you're on.

Update `docs/STATUS.md` when you finish a piece of work

## Testing

`npm test` runs every unit test (pytest and Vitest, with type checks) and every end-to-end test (Playwright, in Google Chrome). All three suites run even if one fails, and the command fails if any of them does.

Run it before saying a piece of work is finished, and fix what fails.
