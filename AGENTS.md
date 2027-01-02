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

When what you build differs from `docs/spec.md`, or adds something it doesn't describe, update the spec as part of the same change.

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

## Testing

`npm run check` runs every check: formatting (Prettier, ruff), lint (ESLint, ruff, with a complexity limit of 15 per function), types (tsc, ty), secrets (gitleaks) and `npm test`. They all run even if one fails, and the command fails if any of them does.

GitHub Actions runs `npm run check:quick` on every push (`.github/workflows/ci.yml`), so the end-to-end tests run only on your own computer.

Run `npm run check` before saying a piece of work is finished, and fix what fails. Don't weaken a rule or a coverage limit to make it pass; if a rule doesn't suit the project, ask first.

- `npm run check:quick`: the same without the end-to-end tests, for use while working
- `npm run format`: fixes the formatting
- `npm test`: the tests alone, which are pytest and Vitest (with type checks and at least 80% coverage each) and Playwright in Google Chrome

## Hooks

- `lefthook.yml`: before each commit, formats the staged files, then runs lint and types on the folder and gitleaks on the staged changes. No tests. `npm install` sets it up.
- `.claude/hooks/check-on-stop.mjs`: when Claude Code finishes a turn, runs `npm run check:quick` and hands back any failure, once.
- `.claude/hooks/protect-env.mjs`: stops Claude Code from editing `.env`. It also refuses any shell command that names the file.
- `.claude/hooks/read-only-bash.mjs`: for the `reviewer` subagent alone (set in `.claude/agents/reviewer.md`), lets through only shell commands that read.
