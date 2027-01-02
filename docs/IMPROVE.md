# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Check in the code that each Important review finding is fixed, and tell the person about any that is not.
2. Look at what went wrong on this change: the review's findings, fixed or not, what the person corrected and what the checks caught. Take these from the record: Claude Code keeps each session's messages and command output in `~/.claude/projects/`. Without a record, ask the person. A failure caused on purpose, to try out a check, does not count. Copy nothing private from the record into the repo.
3. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. It has happened twice if it is under "Seen once" below: then take it off that list. Add to the list each new mistake that no check catches.
4. Remove anything out of date: compare what AGENTS.md, docs/spec.md and docs/STATUS.md say with the code.
5. Improve this file, so that the next round makes a better change. Keep this as the last step.

## Seen once

- Tests that fail on a harmless edit, such as reordering lines or merging files (dark mode).
- A design shown before it looked finished (MVP mockups).
