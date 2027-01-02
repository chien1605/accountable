## How to run

You need [Node.js](https://nodejs.org) 24 or later and [uv](https://docs.astral.sh/uv/). The tests also need Google Chrome, and the checks need [gitleaks](https://github.com/gitleaks/gitleaks).

```
npm install           once, with internet: installs the packages, the Python environment and the git hook
npm run dev           every time, works offline: then open http://127.0.0.1:5173
npm run check         runs all the checks and tests
npm run check:quick   the same without the end-to-end tests
npm run format        fixes the formatting
npm test              runs all the tests
npm run seed          resets to the sample data, erasing your changes
```

Stop the app with Ctrl+C. On Windows, answer Y if it asks to terminate the batch job. Your data is in `data/accountable.db`.

## Progress

The MVP is built. All eight phases of `docs/changes/mvp/plan.md` are done, but it is not signed off: see "Still to check". The success criteria numbered below are in `docs/changes/mvp/intent.md`.

- Phase 1, skeleton and early checks: done. Drag and drop works with columns that scroll, on a page that scrolls sideways.
- Phase 2, data: done. Tables, deal rules, sample data and `npm run seed`. The database is `data/accountable.db`.
- Phase 3, organizations: done. Table with search and sorting, add and edit, delete with counts, and a page for each organization.
- Phase 4, contacts and deals: done. Their tables, pages and forms, the status filter, and the tables on record pages. Success criteria 2 and 3 pass.
- Phase 5, activities and timelines: done. Log, edit, delete and mark done, on contact and deal pages, with changes of stage in the timelines.
- Phase 6, pipeline board: done. Cards drag between and within columns, totals change at once, a move that fails is undone, and late cards are marked. Success criterion 4 passes.
- Phase 7, dashboard: done. The four figures, the charts, donut and funnel, follow-ups and recent activity. Success criteria 5 and 6 pass.
- Phase 8, finish: done on Windows. Every screen compared with mockup A and the brand at 1280px and 1440px wide, empty and error states, and install and run from a clean copy of the files. `npm test` takes a screenshot of each screen into `test-results/screens/`.
- Match to mockup A: dashboard and pipeline measured against the mockup in the browser and corrected (spacing, charts, tooltips, sidebar, drag outline). The sample data's follow-ups and recent activity still differ from the mockup's. Side-by-side pictures are in `docs/screenshots/`.
- `npm test` now also runs while the app is running.
- 2027-01-01: reorganized the docs. `docs/spec.md` now describes the whole product as it stands, and each change's intent and plan are in `docs/changes/<branch name>/`, starting with `mvp`.
- 2027-01-01: added `docs/STANDARDS.md` to what agents read and what reviews check.
- 2027-01-01: added `npm run check`, `check:quick` and `format`. To pass them, split the two longest forms, fixed type errors in the backend and added frontend tests. TypeScript 7 does the type checks, and ESLint reads the code with TypeScript 6 (both are aliased in `package.json`) until typescript-eslint supports 7.
- 2027-01-01: added three hooks: a lefthook pre-commit hook (format, lint, types, gitleaks), and for Claude Code a `check:quick` run at the end of each turn and a block on editing `.env`. The last two are in `.claude/`, so other coding agents don't get them.
- 2027-01-01: added CI (`.github/workflows/ci.yml`): gitleaks, then `npm run check`, on every push. Its steps passed in an Ubuntu 26.04 container, the first run of the project on Linux. It has since been pushed to GitHub; how its runs went there is not recorded here.
- 2027-01-02: added `docs/IMPROVE.md`: at Deploy, what went wrong on a change goes back into the instructions and checks.
- 2027-01-02: added dark mode, all five phases of `docs/changes/dark-mode/plan.md`. A toggle at the bottom of the sidebar switches, and the browser remembers. Every colour is now a variable in `tokens.css`, and unit tests keep it that way and check the contrast of the dark pairs. Light mode matched pictures taken before the change, pixel for pixel, on every screen and dialog (toggle hidden) and in hover, tooltip and drag states. Screenshots of the dashboard and pipeline in both modes are in the change folder; `npm test` now pictures every screen in both.
- 2027-01-02: followed `docs/IMPROVE.md` for dark mode. `AGENTS.md` now asks for the spec to be kept in step with what is built, and the review findings still open are under "Known issues".
- 2027-01-02: added two Claude Code subagents in `.claude/agents/`, both on Sonnet. `reviewer` reviews a branch against `docs/REVIEW.md`, and a hook lets its shell only read. `ui-check` checks the running app against the brand and the spec, with screenshots in `.playwright-mcp/`. Neither has been run yet.
- 2027-01-02: CI now runs `npm run check:quick` instead of `npm run check`, so it leaves out the end-to-end tests, and it no longer uploads a Playwright report. Nothing runs those tests automatically now, so run `npm run check` before each merge.

### Known issues

Found while writing tests or in review, not yet fixed. The MVP's review rated the first three Important.

- The backend accepts any `Host` header, so a website could get at your data by DNS rebinding while the app runs.
- Delete a record from its own page, then press Back: the deleted record shows again.
- A follow-up marked done stays done when its date is changed or cleared, so the new date arrives already done.
- If the browser refuses to store data, the dark mode toggle turns the page dark and cannot turn it back until a reload.
- Board: if two queued moves fail and the reload fails too (the app has stopped), the first card can stay where it was dropped.
- Short money rounds `$999,950` to `$1000k` rather than `$1M`.
- An address such as `/deals/abc` shows a technical message.
- The Website column sorts with the `https://` that it does not show.
- The dashboard says "Up 0%" for a fall of under half a percent.
- The overdue follow-ups card shows initials only, so a screen reader gets no names.
- A late card on the pipeline whose date shows a year cuts off its probability, in both modes.

### Still to check

- Criterion 8: a person uses every section and action in Chrome, with the console open. So far only scripts have driven it.
- Criterion 7: look through the screens yourself.
- Dark mode: open a date picker and a drop-down. Screenshots cannot show the popups the browser draws.
- With the network off: `npm run dev`, then use the app. The tests only check that no request leaves `127.0.0.1`.
- Mac: never run there. Linux: only the checks, in a container; nobody has used the app there.

Before the build:

- 2026-12-26: clarified `docs/changes/mvp/intent.md` through an interview: what deleting does to linked records, which links are required, the usual probability of each stage, what closing a deal changes, what a contact's timeline includes, and the dashboard's time ranges.
- 2026-12-26: wrote `docs/spec.md`, the requirements and design for the MVP.
- 2026-12-26: made three dashboard and pipeline mockups (A, B, C) with screenshots in `docs/mockups/`. Mockup A was chosen.
- 2026-12-27: wrote `docs/changes/mvp/plan.md`: files, eight phases, risks and tests.
