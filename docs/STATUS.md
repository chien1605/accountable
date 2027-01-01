## How to run

You need [Node.js](https://nodejs.org) 24 or later, [uv](https://docs.astral.sh/uv/) and Google Chrome (for the tests only).

```
npm install     once, with internet: installs the packages and the Python environment
npm run dev     every time, works offline: then open http://127.0.0.1:5173
npm test        runs all the tests
npm run seed    resets to the sample data, erasing your changes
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

### Still to check

- Criterion 8: a person uses every section and action in Chrome, with the console open. So far only scripts have driven it.
- Criterion 7: look through the screens yourself.
- With the network off: `npm run dev`, then use the app. The tests only check that no request leaves `127.0.0.1`.
- Mac and Linux: never run there.

Before the build:

- 2026-12-26: clarified `docs/changes/mvp/intent.md` through an interview: what deleting does to linked records, which links are required, the usual probability of each stage, what closing a deal changes, what a contact's timeline includes, and the dashboard's time ranges.
- 2026-12-26: wrote `docs/spec.md`, the requirements and design for the MVP.
- 2026-12-26: made three dashboard and pipeline mockups (A, B, C) with screenshots in `docs/mockups/`. Mockup A was chosen.
- 2026-12-27: wrote `docs/changes/mvp/plan.md`: files, eight phases, risks and tests.
