# Spec: Accountable

What the product is and how it is designed, as it stands today. It uses the stack in `docs/TECH_STACK.md` and the brand guidelines in `.claude/skills/brand/SKILL.md`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that is meant to grow into a full Business OS, including ERP. Today it is a sales CRM for one salesperson, running on their own computer, with no other systems involved. It has five sections:

- **Dashboard**, the landing page: how sales are going at a glance.
- **Organizations**: the companies we do business with.
- **Contacts**: the people we deal with, including leads and customers.
- **Deals**: the potential sales.
- **Pipeline**: the deals as cards on a board, one column per stage.

## Requirements

### General

- G1. Runs locally on Mac, Linux and Windows with one command, `npm run dev`, and needs no internet to use. Setup is `npm install`, once, with internet; it needs Node 24 or later and uv.
- G2. One person, no sign-in. The servers listen only on `127.0.0.1`.
- G3. Every change is saved at once and survives a refresh and a restart.
- G4. `npm run seed` resets to the sample data, erasing your changes, whether or not the app is running.
- G5. Light mode by default, with a dark mode. A toggle on every page switches between them. The choice is kept in the browser, so it survives a reload, a restart and `npm run seed`; another browser starts in light mode. Laptop or desktop screens (1280px wide and up).
- G6. Not included: sign-in, user accounts or several users; following the device's own light or dark setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

### Records

| Record | Fields (required in bold) |
|---|---|
| Organization | **name**, website, industry, notes |
| Contact | **name**, **status** (lead, qualified, customer), email, phone, job title, organization |
| Deal | **name**, **organization**, **stage** (New, Qualified, Proposal, Negotiation, Won, Lost), **value**, **probability** (0 to 100), **close date** (expected or actual), main contact |
| Activity | **type** (note, call, email), **contact or deal** (exactly one), **description**, **when it happened**, follow-up date, done |

- An organization has many contacts and many deals.
- A lead is a contact with the lead status. There is no separate list of leads.
- A deal's main contact can be any contact. The form lists those at the deal's organization first.
- Values are whole US dollars, from 0 to a trillion.
- Text is trimmed of surrounding spaces. Notes and descriptions hold up to 5,000 characters, other text up to 200.

### Deals

- D1. Usual probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0.
- D2. A change of stage sets the usual probability. A probability set by hand is kept until the next change of stage. In the deal form, picking a stage fills in its probability, which can be overwritten before saving; picking the saved stage again restores the saved values.
- D3. Moving to Won or Lost sets the close date to today, still editable. A deal added as Won or Lost also gets today. Reopening keeps the date.
- D4. When a deal becomes Won (moved, edited or added as Won), its main contact becomes a customer. Reopening does not undo this.
- D5. Every change of stage, from the board or the form, adds a timeline entry such as "Moved from Proposal to Negotiation".
- D6. A deal is late when it is open (not Won or Lost) and its close date is before today. It stands out in tables, on its page and on its card.
- D7. A new deal defaults to stage New and a close date 30 days from today.
- D8. A card stays where it is dropped in a column. New deals, and deals whose stage is changed in the form, go to the bottom.

### Deleting

Deleting always asks first and says how many linked records are deleted or kept. It happens completely or not at all.

| Deleted | Also deleted | Kept |
|---|---|---|
| Organization | its deals, and their activities and stage changes | its contacts, with no organization |
| Contact | activities logged on the contact | their deals, with no main contact |
| Deal | its activities and stage changes | |
| Activity | | |

### Activities and follow-ups

- A1. Log from any contact or deal page. Activities can be edited and deleted. Stage change entries cannot, because the timelines and funnel depend on them.
- A2. Timelines are newest first. A deal's shows its activities and stage changes. A contact's shows its own activities plus the activities and stage changes of deals where they are the main contact, labelled with the deal's name. If a deal's main contact changes, its history moves with it.
- A3. A follow-up is open until marked done, from the dashboard or a timeline. Unticking "Follow-up done" when editing reopens it. Overdue: date before today. Upcoming: today to 14 days ahead. Later ones show only in timelines until they come within 14 days.

### Tables

- T1. Every table, including those on record pages, has search, sortable column headings, an add button, and edit and delete on each row.
- T2. Adding from a record page fills in the link to that record.
- T3. Contacts can also be filtered by status.

## Design

### Architecture

```
Browser (React, Vite, port 5173)
   |  /api  (Vite proxy)
FastAPI (Uvicorn, port 8000)
   |  SQLAlchemy Core
SQLite file: data/accountable.db
```

The backend owns the rules and the dashboard figures. The frontend repeats a few rules so that it can respond at once: the usual values in the deal form, and moves, late marks and totals on the board (`frontend/src/lib/`). A change to those rules has to be made in both places.

The choice of light or dark mode is kept in the browser's local storage. The backend knows nothing about it.

"Today" is the computer's local date. Dates are stored as dates and times as local times, with no time zone conversion.

The app runs from the two development servers; there is no production build or deployment. The database path can be set with `ACCOUNTABLE_DB` and the ports with `UVICORN_PORT` and `ACCOUNTABLE_WEB_PORT`, which the end-to-end tests use to run a copy of their own.

### Repo layout

```
package.json          npm scripts; frontend/ is a workspace
pyproject.toml        uv.lock beside it
backend/              app, database, schemas, rules, deletes, seed, routes, tests
frontend/src/         pages, components, board, charts, api, lib, styles, test
e2e/                  Playwright tests
docs/                 this spec and the other documents
data/                 database file (ignored by git)
```

`course/`, `community_contributions/` and `assets/` are course material and not part of the product.

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Loading and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts (the funnel is drawn by hand, because Recharts' only runs top to bottom) |
| Drag and drop | @hello-pangea/dnd |
| Dialogs | Radix UI |
| Icons | lucide-react |
| Fonts | @fontsource |
| Running both servers | concurrently |

Styling is plain CSS. Every colour is a variable in `frontend/src/styles/tokens.css`, with its value for each mode. Components and charts use the variables and set no colours of their own.

### Data model

- `organization`: id, name, website, industry, notes
- `contact`: id, name, email, phone, job_title, organization_id (nullable), status
- `deal`: id, name, organization_id, contact_id (nullable), stage, value, probability, close_date, position
- `activity`: id, type, contact_id or deal_id, description, happened_at, follow_up_date (nullable), done
- `stage_change`: id, deal_id, from_stage (null when the deal is added), to_stage, changed_at

`stage_change` rows feed timelines, recent activity and the funnel. The row for a newly added deal is used only by the funnel and is not shown. `position` orders cards within a column. Ids are never reused.

SQLite does not enforce the links between records, so deletes and their knock-on effects are written out in code, in one transaction.

The database is filled with sample data only when it is first created, so deleting everything does not bring it back. Reset rebuilds the tables without removing the file, which Windows would block while the app is running. There are no migrations, so a schema change needs a reset.

### API

All under `/api`, JSON in and out.

| Route | Purpose |
|---|---|
| `GET, POST /organizations`, `/contacts`, `/deals` | list and add |
| `GET, PUT, DELETE /{type}/{id}` for those three | one record; `GET` includes an organization's contacts and deals, and a contact's deals |
| `GET /{type}/{id}/delete-impact` for those three | counts for the confirm dialog |
| `GET /contacts/{id}/timeline`, `/deals/{id}/timeline` | timelines |
| `POST /activities`, `PUT, DELETE /activities/{id}` | log, edit, mark done, delete |
| `POST /deals/{id}/move` | `{stage, position}` from the board |
| `GET /dashboard` | all dashboard figures |
| `GET /health` | says the app is up |

Invalid input, including a link to a record that does not exist, returns 422 with a message the form can show. An unknown id returns 404. Lists are returned whole; search, sort and filter happen in the browser, which is plenty for one person's data.

### Screens

A sidebar holds the five sections and, at the bottom, the light and dark toggle above the tagline "Know what to do next." The toggle is an icon and a label naming the mode it switches to: "Dark mode" or "Light mode". Each record has its own page and address, with Edit and Delete. Adding and editing happen in a dialog.

| Screen | Contents |
|---|---|
| Dashboard | See below |
| Organizations | Table: name, industry, website, contacts, open deals |
| Organization page | Industry, website, notes; contacts table, deals table |
| Contacts | Status filter; table: name, organization, job title, email, status |
| Contact page | Status, organization, job title, email, phone; their deals; timeline with "Log activity" |
| Deals | Table: name, organization, stage, value, probability, close date |
| Deal page | Stage, organization, main contact, value, probability, close date; timeline with "Log activity" |
| Pipeline | See below |

Screens with nothing to show say so and offer to add. A page that cannot load, a record that does not exist and an unknown address each say so. A save that fails says why; a form stays open with what was typed, and the screen behind it shows what is stored.

**Dashboard**, under today's date, top to bottom:

1. Four figures: open pipeline value (with the number of open deals and a bar split by stage), expected revenue (value times probability, with its share of the open value), revenue won this month (with the change since last month and a small line of the past year) and overdue follow-ups (with the oldest due date and who they are with).
2. Line chart of revenue won per month and bar chart of deals won per month, each with its 12-month total. Both cover this month and the 11 before, by close date, with empty months shown as zero.
3. Open pipeline by stage, as a donut with the value, number of deals and expected revenue of each stage, and the sales funnel from New to Won: the value and number of deals that reached each stage, and the share of value carried from each to the next.
4. Follow-ups (overdue first, then upcoming, each with a done button), and the 10 latest activities and stage changes.

In the funnel a deal counts at every stage up to the furthest one it has ever reached, including deals later lost. A deal added straight at Proposal also counts at New and Qualified, and one that was only ever Lost counts as New.

**Pipeline board.** Six columns. Each card shows the organization, deal name (a link to its page), value, close date and probability. A card can be dropped anywhere in a column, including the empty space below the last card, and can also be moved with the keyboard. It moves at once and the totals update with it; the move is then saved, one at a time in the order made. If saving fails, the card is put back and the screen says so. Each column header has its count, total, expected revenue and an add button, which adds a deal at that stage. The board header has the total and expected revenue of open deals. Six columns share the width and each scrolls by itself. In a narrow window the whole page scrolls sideways, not the board, because the drag library cannot handle one scrolling box inside another.

### Look

Every screen should be sharp, modern and professional, and a pleasure to use, in both modes. The brand guidelines take priority over any general design guidance. The dashboard should be visually striking; it and the pipeline follow mockup A (`docs/mockups/a-dashboard.png` and `a-pipeline.png`). The mockup shows light mode; dark mode has the same layout.

| | Light mode | Dark mode |
|---|---|---|
| Page | `#F0F4F5` | `#04232E` |
| Panels, cards, dialogs and sidebar | white | black |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Muted text | `#5B717B` | `#94A9B1` |

- Panels have rounded corners, no outlines and no single-edge borders.
- Everything follows the mode, including charts and their tooltips, messages and the browser's own controls (date pickers, drop-downs and scroll bars). What stands out in light mode, such as this month's bar, also stands out in dark mode. A reload in dark mode does not flash light first.
- In dark mode, text has a contrast of at least 4.5:1 with what is behind it, or 3:1 for large text (WCAG AA).
- Instrument Sans for headings and body, JetBrains Mono for numbers and money, Instrument Serif only for the tagline. The fonts ship with the app.
- Primary buttons Sea Green with Midnight text. Delete buttons in the darker Raspberry with white text. Both are the same in either mode.
- Brand colours for large shapes, the same in both modes. Small text uses darker shades in light mode and lighter shades in dark mode, so that it stays readable.
- No gradient fills, apart from the faint one under the line chart.
- Plain, short labels, no exclamation marks. Money is shown as `$12,500`, shortened where space is tight (`$67.3k`). Dates are shown as `16 Jan`, with the year when it is not this one.

| Use | Fill | Small text, light | Small text, dark |
|---|---|---|---|
| New | `#06D6A0` | `#036B50` | `#6EE7C5` |
| Qualified | `#FFC145` | `#8A5A00` | `#FFD57A` |
| Proposal | `#F78C6B` | `#A8431F` | `#FBAE96` |
| Negotiation | `#118AB2` | `#0C6A8A` | `#6FC3E0` |
| Won | `#036B50` | `#036B50` | `#6EE7C5` |
| Lost | `#9AAAB1` | none | none |
| Late, overdue | `#EF476F` | `#B81E47` | `#FF8FA8` |

Colour is never the only signal: stages are named, and late and overdue items carry a word as well.

### Sample data

12 organizations across several industries, 30 contacts at all three statuses, 44 deals covering every stage and 25 activities. Won and lost deals are spread over the past 12 months; open ones close in the coming months, with a few late. Activities include overdue and upcoming follow-ups, and each deal has a matching history of stage changes, so the funnel is realistic.

The data is fixed (not random) and its dates are relative to the day it is loaded. After a few weeks more deals look late and more follow-ups overdue, until the next reset.

## Testing

`npm test` runs all three suites. It fails if any test fails, or if the unit test coverage of the backend or the frontend is under 80%. Tests use a database of their own.

`npm run check` runs the formatting, lint, type and secret checks and then `npm test`, and fails if any of them does. `npm run check:quick` leaves out Playwright. The secret check is gitleaks, over the git history and the working folder. In the working folder it skips `.env`, `.venv/` and `test-results/`, which git ignores.

Before each commit, lefthook formats the staged files, then runs the lint and type checks, and gitleaks on what is staged. It runs no tests.

On every push to any branch, GitHub Actions (`.github/workflows/ci.yml`) scans the git history with gitleaks, then runs `npm run check:quick` on Ubuntu. CI lints and type-checks the end-to-end tests but does not run them; they run only with `npm run check` or `npm test` on your own computer.

- **pytest**: deal rules, each delete case, records and input checks, timelines, dashboard figures, moves and ordering, seeding and reset.
- **Vitest**, with type checks: every screen and component against a pretend server, including forms, tables, charts, delete messages and moving cards by keyboard, the formatting and board rules in `lib/`, and the contrast of the dark mode's colour pairs.
- **Playwright**, in Google Chrome: each section end to end, the light and dark toggle and that it is remembered after a reload, restart and reset, dates west of UTC, empty and error states, and screenshots of the screens in `test-results/screens/`. Tests fail on unexpected console errors or warnings, and on any request that leaves the computer.
- **By hand**: someone uses the app in a real browser the way a salesperson would, checks each screen by eye in both modes and confirms the console has no errors. Passing tests is necessary, but it isn't enough.
