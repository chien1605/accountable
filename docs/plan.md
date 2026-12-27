# Plan: the Accountable MVP

How we build `docs/spec.md`, with the look of mockup A (`docs/mockups/a-dashboard.png` and `a-pipeline.png`). `docs/intent.md` wins over both.

## Files that change

Everything in this tree is new.

```
package.json            npm scripts (dev, test, seed); frontend workspace; install also runs uv sync
package-lock.json       generated
pyproject.toml          Python dependencies and pytest settings
uv.lock                 generated
.python-version         3.12

backend/
  __init__.py
  main.py               builds the app and registers the routes
  database.py           the five tables, the engine, creates and fills a new database
  schemas.py            request and response shapes, input checks
  rules.py              deal rules, late and overdue, funnel and monthly figures
  deletes.py            what a delete removes, and the counts shown before it
  seed.py               sample data; what npm run seed calls
  routes/               organizations.py, contacts.py, deals.py, activities.py, dashboard.py
  tests/                conftest.py and the pytest files listed under Proof

frontend/
  package.json, index.html, vite.config.ts, tsconfig.json
  src/
    main.tsx, App.tsx   entry and routes
    api/                client.ts, types.ts, queries.ts
    lib/                format.ts (money, dates), stages.ts, board.ts (moves and totals)
    components/         Layout, DataTable, OrganizationsTable, ContactsTable, DealsTable,
                        FormDialog, OrganizationForm, ContactForm, DealForm, ActivityForm,
                        ConfirmDelete, Timeline, FollowUps, Avatar, ProbabilityRing
    charts/             RevenueLine, DealsBars, StageDonut, Funnel, Sparkline
    board/              Board, Column, DealCard
    pages/              Dashboard, Organizations, OrganizationDetail, Contacts,
                        ContactDetail, Deals, DealDetail, Pipeline
    styles/             tokens.css (brand colours and fonts), app.css
    test/               setup.ts
                        Vitest files sit beside the code they test

e2e/
  playwright.config.ts  own ports and database, installed Chrome, one test at a time
  app.ts                starts, stops and resets the app
  *.spec.ts             the Playwright files listed under Proof
```

Existing files that change: `docs/STATUS.md` (how to install and run, progress after each phase) and `docs/spec.md` (records the choice of mockup A). `.gitignore` already covers the database, `node_modules`, `.venv` and test output. `README.md`, `intent.md`, `TECH_STACK.md` and the mockups stay as they are.

## Order of work

Each phase ends with `npm test` passing and `docs/STATUS.md` updated, so it is a safe place to stop, look and commit.

### Phase 1. Skeleton and early checks

- Root scripts, uv project, a FastAPI health route, a React app with the sidebar and five empty pages, brand colours, fonts bundled with the app.
- One small test each in pytest, Vitest and Playwright, so `npm test` is real from the start.
- A throwaway board to prove drag and drop: columns that scroll by themselves, on a page that scrolls sideways, dragged by a Playwright mouse.
- **Done when** `npm install`, `npm run dev` and `npm test` work from a fresh clone, and the drag check runs with a clean console.

### Phase 2. Data

- The five tables, the rules in `rules.py`, the sample data and reset.
- `happened_at` and `changed_at` hold date and time, so entries from the same day stay in order. Close and follow-up dates are dates only.
- **Done when** the database, seed and rule tests pass, and `npm run seed` works while the app is running.

### Phase 3. Organizations, end to end

- Routes, the shared table, the add and edit dialog, delete with counts, the organization page.
- This sets the pattern the next phases copy.
- **Done when** an organization can be added, found, sorted, edited and deleted in the browser, and deleting one removes its deals.

### Phase 4. Contacts and deals

- Their routes, tables, pages and forms, the status filter, the other delete cases, and the tables on record pages.
- In the deal form, picking a stage fills in the probability, and today's date for Won or Lost. What the form shows is what gets saved. The server applies the usual values only when none are sent.
- **Done when** success criteria 2 and 3 pass.

### Phase 5. Activities and timelines

- Log, edit, delete and mark done; deal and contact timelines; stage change entries.
- **Done when** the timeline part of criterion 5 passes.

### Phase 6. Pipeline board

- Columns, cards and dragging as in mockup A; totals that change at once; add in a column; late cards.
- **Done when** criterion 4 passes.

### Phase 7. Dashboard

- Figures, charts, donut, funnel, follow-ups and recent activity, as in mockup A.
- **Done when** criteria 5 and 6 pass.

### Phase 8. Finish

- Every screen against the brand and mockup A at 1280px and 1440px wide; empty and error states; install and run instructions in `STATUS.md`.
- The checks by hand listed under Proof.
- **Done when** all eight success criteria pass.

## Risks

The plan assumes the proposed answers to the nine concerns at the top of `spec.md`. Changing one is cheapest before phase 2.

| Risk | What we do |
|---|---|
| The drag library cannot handle a scrolling list inside another scrolling box (its 18.0.1 source says nested scroll containers are not supported). A board that scrolls sideways with columns that scroll down is exactly that. | Only the columns scroll. In a narrow window the whole page scrolls sideways, not the board. Proved in phase 1. |
| Mockup A was only drawn 1440px wide. At 1280px the sidebar and six 180px columns do not fit. | Columns shrink to about 165px and long names are cut short. Screenshots at both widths. |
| A dropped card jumps back for a moment while it saves. | Update the board as the card is dropped, then save. If the save fails, put the card back and say so. |
| Two quick moves saved out of order leave wrong positions. | Send moves one at a time and reload the board after the last. |
| A Playwright drag made in one jump is often not picked up by this library. | A helper that moves the mouse in several steps. |
| TanStack Table (9), React Router (8) and Vite (8) are new major versions, which I know less well than earlier ones. | Read their current documentation before using each, and pin versions. |
| Dates can show a day early, because JavaScript reads `2026-12-27` as UTC. This computer is east of UTC, so the mistake would not show here. | Read dates by their parts. One end-to-end test runs the browser west of UTC. |
| Sample data is set relative to today. Loaded on the 1st of a month or on 1 January, charts and "won this month" could be empty. | Place it by month, never later than today. Seed tests use awkward dates. |
| SQLite only enforces links between records if switched on with a raw SQL statement, which the stack rules out. | Deletes and their effects are written in code, ids are never reused, and a test looks for leftover rows. |
| Recharts' funnel only runs top to bottom, so mockup A's sideways funnel needs custom drawing. | Draw it as the one custom chart. A top-to-bottom funnel is the alternative if you prefer to stay with the library. |
| Early in a month, "won this month" is compared with a whole month, so mockup A's percentage will nearly always show a fall. | Build it as drawn, with no percentage when last month was zero. Showing last month's total instead would avoid this. |
| Anything fetched while the app runs breaks "no internet". | Fonts are bundled, `uv run` runs offline, and a test fails on any request that leaves the computer. |
| On Windows, stopping the app can leave Python holding the port, and `localhost` may not mean `127.0.0.1`. | Use `127.0.0.1` everywhere. The test helper stops every process it started. |
| Only Windows can be tested here. | Scripts avoid shell-specific commands. Mac and Linux stay unproven until someone runs them there. |

## Proof

`npm test` runs all three kinds of test and fails if any fails. Tests use their own database. The rules take "today" as a value, so their results do not depend on the day they run.

### Unit tests: backend (pytest)

**`test_database.py`**
- A new database is created and filled with the sample data.
- Changes are still there when the app starts again, and sample data is not added twice.
- After everything is deleted, a restart leaves it empty.
- Reset brings back the sample data while the app has the database open.

**`test_seed.py`**
- About 12 organizations, 30 contacts and 40 deals, covering every stage and contact status.
- Includes late deals, past won and lost deals, and overdue and upcoming follow-ups.
- Each deal's stage history is in date order and ends at its current stage.
- All of this holds when loaded on 1 January, 1 March, 29 February and the 31st of a month.

**`test_records.py`**
- Add, read and edit each kind of record; reading one returns its linked records.
- Refused with a message: missing name, unknown organization, probability outside 0 to 100, negative value, an activity with both or neither of a contact and a deal.
- An unknown id returns 404.

**`test_deals.py`** (rules D1 to D7)
- A new deal defaults to New, 10% and a close date 30 days out.
- Each stage gives its usual probability.
- A probability set by hand survives other edits and moves within a column, and is replaced on a change of stage. One sent along with a new stage is kept.
- Won and Lost set the close date to today, which can then be edited. Reopening keeps it.
- Winning by move, edit or adding as Won makes the main contact a customer. Reopening does not undo it. A deal with no contact works.
- Each change of stage adds one history entry. A reorder, or a save that changes nothing, adds none.
- Late means open with a close date before today. Not today, and never Won or Lost.

**`test_board.py`**
- A card stays where it is put: top, middle, bottom, an empty column, or a new place in its own column.
- A position past the end goes to the bottom, as do new deals and deals restaged in the form.

**`test_deletes.py`**
- Organization: its deals, their activities and history go; its contacts stay with no organization.
- Contact: their own activities go; their deals and those deals' activities stay.
- Deal: its activities and history go. Activity: only itself.
- The counts shown before deleting match what is removed.
- Nothing is left pointing at a deleted record, and ids are not reused.

**`test_activities.py`**
- Timelines are newest first, including entries from the same day.
- Stage changes appear; the "deal added" entry does not.
- A contact's timeline includes deals where they are main contact, labelled, and follows a change of main contact.
- Yesterday is overdue; today and 14 days ahead are upcoming; 15 days ahead and done ones are not listed.

**`test_dashboard.py`**
- Twelve months by close date, empty months as zero, older ones left out.
- Open pipeline, expected revenue, won this month and last month.
- The funnel counts the furthest stage each deal reached, including lost and reopened deals.
- Recent activity is the 10 latest of both kinds.
- Figures change after a deal is won and a follow-up is added.

### Unit tests: frontend (Vitest)

- **`format.test.ts`**: money shows as `$12,500`; a date shows the same day that was stored.
- **`board.test.ts`**: a move updates order, probability and both totals at once; moving to Won clears the late mark; a failed save restores the board.
- **`DataTable.test.tsx`**: search; text, money and dates sort by value; add, edit and delete are offered; an empty table says so.
- **`ContactsTable.test.tsx`**: the status filter.
- **`DealForm.test.tsx`**: picking a stage fills in probability, and the date for Won and Lost; a typed value is what gets sent; going back to the saved stage restores the saved values.
- **`ActivityForm.test.tsx`**: the time defaults to now; a description is required.
- **`ConfirmDelete.test.tsx`**: the message says what else is deleted and what stays.
- **`Timeline.test.tsx`**, **`DealCard.test.tsx`**: late and overdue carry a word as well as a colour; a contact's timeline labels deal entries.

### End-to-end tests (Playwright)

- **`startup.spec.ts`** (criterion 1): opens on the dashboard; all five sections show sample data; no console errors or warnings; no request leaves `127.0.0.1`.
- **`records.spec.ts`** (criterion 2): for organizations, contacts and deals, add, search, sort, edit and delete with its confirm message; linked records end up right; changes survive a reload; the same actions work on a record page's table.
- **`restart.spec.ts`** (criterion 2): changes survive stopping and starting the app; the reset command brings back the sample data.
- **`links.spec.ts`** (criterion 3): the status filter; each record page lists its linked records.
- **`pipeline.spec.ts`** (criterion 4), dragging with the mouse:
  - Across columns changes stage and probability, and the deals list shows both.
  - To Won sets today's date and makes the contact a customer.
  - A drop on empty space, and a reorder within a column, stay after a reload.
  - Totals change before the save finishes; a failed save puts the card back.
  - Add in a column; late cards are marked.
  - At 1280px, dragging in a long column logs no warnings.
- **`activities.spec.ts`** (criterion 5): log on a contact and on a deal; newest first; a stage change entry; the contact's timeline shows the deal's; edit and delete; a follow-up appears on the dashboard as upcoming or overdue and goes when marked done.
- **`dashboard.spec.ts`** (criterion 6): figures equal those worked out from the lists; winning a deal and adding a follow-up change them; every chart is on screen.
- **`dates.spec.ts`**: with the browser west of UTC, dates show as entered.
- **`screens.spec.ts`**: a screenshot of every screen at 1280px and 1440px wide, for the check by eye.

### By hand (criteria 7 and 8)

- Every section and every action, in Chrome with the console open.
- Each screenshot looked at against mockup A and the brand.
- With the network off: `npm run dev`, then use the app.
- From a fresh clone, following only `STATUS.md`: `npm install`, `npm run dev`.
- The same on Mac and Linux, if someone has one.

### Success criteria

| Criterion | Proved by |
|---|---|
| 1. Starts with one command, sample data everywhere | `startup.spec`, fresh clone by hand |
| 2. Add, search, sort, edit, delete, restart, reset | `records.spec`, `restart.spec`, `test_deletes`, `test_database` |
| 3. Status filter and linked records | `links.spec`, `ContactsTable` |
| 4. Pipeline | `pipeline.spec`, `test_board`, `test_deals`, `board.test` |
| 5. Timelines and follow-ups | `activities.spec`, `test_activities` |
| 6. Dashboard figures | `dashboard.spec`, `test_dashboard` |
| 7. Looks right and follows the brand | `screens.spec` and by eye |
| 8. Used end to end | By hand |
