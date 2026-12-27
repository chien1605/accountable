# Spec: the Accountable MVP

Requirements and design for the product described in `docs/intent.md`, using the stack in `docs/TECH_STACK.md` and the brand guidelines in `.claude/skills/brand/SKILL.md`. If this document disagrees with `intent.md`, `intent.md` wins.

## Concerns

Each one has a proposed answer, and the rest of the spec assumes it. Please check these first.

1. **One command to start.** A new computer needs Node, uv and a first download of dependencies before `npm run dev` can work. Proposal: `npm install` once as setup (it also runs `uv sync`), then `npm run dev` every day, offline. Someone non-technical will probably need help with the setup.
2. **Fonts and offline use.** The brand takes fonts from Google Fonts, but the app must work with no internet. Proposal: ship the same fonts inside the app using the `@fontsource` packages.
3. **Six stages, five brand colours.** The brand order would make Raspberry, its alert colour, the fifth stage (Won). Proposal: the four open stages follow the brand order, Won is a deep Sea Green, Lost is grey, and Raspberry is kept for late and overdue.
4. **White text on Cerulean and Raspberry is hard to read at small sizes** (contrast about 4.0 and 3.6 to 1, under the usual 4.5). Proposal: use the brand colours for large shapes and large bold text, and darker shades behind or for small text.
5. **Follow-ups more than 14 days out.** `intent.md` says a follow-up shows on the dashboard until done, and also that the dashboard shows those due in the next 14 days or overdue. Proposal: later ones show only in timelines until they come within 14 days.
6. **The funnel is not defined.** Proposal: a deal counts at every stage up to the furthest one it has ever reached, including deals later lost. A deal added straight at Proposal also counts at New and Qualified.
7. **A contact's timeline follows the current main contact.** If a deal's main contact changes, its whole history moves to the new contact's timeline.
8. **Sample data ages.** Its dates are set relative to the day it is loaded, so after a few weeks more deals look late and more follow-ups overdue. `npm run seed` refreshes it, and also erases your own changes.
9. **Choices `intent.md` does not cover.** Values are whole US dollars. Every deal has a close date. Names are required. Stage change entries cannot be edited or deleted, because the timeline and funnel depend on them.

## Requirements

### General

- G1. Runs locally on Mac, Linux and Windows, with no internet needed to use it.
- G2. One person, no sign-in. The servers listen only on `127.0.0.1`.
- G3. Every change is saved at once and survives a refresh and a restart.
- G4. `npm run seed` resets to the sample data, whether or not the app is running.
- G5. Light mode, laptop or desktop screens (1280px wide and up).
- G6. Not included: the list under Constraints in `intent.md`.

### Records

| Record | Fields (required in bold) |
|---|---|
| Organization | **name**, website, industry, notes |
| Contact | **name**, **status** (lead, qualified, customer), email, phone, job title, organization |
| Deal | **name**, **organization**, **stage**, **value**, **probability** (0 to 100), **close date**, main contact |
| Activity | **type** (note, call, email), **contact or deal** (exactly one), **description**, **when it happened**, follow-up date, done |

### Deals

- D1. Usual probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0.
- D2. A change of stage sets the usual probability. A probability set by hand is kept until the next change of stage. In the deal form, picking a stage fills in its probability, which can be overwritten before saving.
- D3. Moving to Won or Lost sets the close date to today, still editable. Reopening keeps that date.
- D4. When a deal becomes Won (moved, or added as Won), its main contact becomes a customer. Reopening does not undo this.
- D5. Every change of stage, from the board or the form, adds a timeline entry such as "Moved from Proposal to Negotiation".
- D6. A deal is late when it is open (not Won or Lost) and its close date is before today. It stands out in tables and on its card.
- D7. A new deal defaults to stage New and a close date 30 days from today.

### Deleting

Deleting always asks first and states the number of records affected.

| Deleted | Also deleted | Kept |
|---|---|---|
| Organization | its deals, and their activities and stage changes | its contacts, with no organization |
| Contact | activities logged on the contact | their deals, with no main contact |
| Deal | its activities and stage changes | |
| Activity | | |

### Activities and follow-ups

- A1. Log from any contact or deal page. Activities can be edited and deleted.
- A2. Timelines are newest first. A deal's shows its activities and stage changes. A contact's shows its own activities plus those of deals where they are main contact, labelled with the deal's name.
- A3. A follow-up is open until marked done, from the dashboard or a timeline. Overdue: date before today. Upcoming: today to 14 days ahead.

### Tables

- T1. Every table, including those on record pages, has search, sortable column headings, an add button, and edit and delete on each row.
- T2. Adding from a record page fills in the link to that record.
- T3. Contacts can also be filtered by status.

## Design

### Architecture

```
Browser (React, Vite, port 5173)
   |  /api  (Vite proxy)
FastAPI (port 8000)
   |  SQLAlchemy Core
SQLite file: data/accountable.db
```

The backend owns all the rules (D1 to D5, deleting, totals), so the frontend only displays and sends changes. "Today" is the computer's local date. Dates are stored as dates, with no time zone conversion.

### Repo layout

```
package.json          npm scripts; frontend/ is a workspace
pyproject.toml        uv.lock beside it
backend/              app, database, rules, seed, tests
frontend/src/         pages, components, api, styles
e2e/                  Playwright tests
data/                 database file (ignored by git)
```

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Loading and refreshing data | TanStack Query |
| Tables | TanStack Table |
| Charts | Recharts |
| Drag and drop | @hello-pangea/dnd |
| Dialogs | Radix UI |
| Icons | lucide-react |
| Fonts | @fontsource |
| Running both servers | concurrently |

Styling is plain CSS with the brand colours as variables.

### Data model

- `organization`: id, name, website, industry, notes
- `contact`: id, name, email, phone, job_title, organization_id (nullable), status
- `deal`: id, name, organization_id, contact_id (nullable), stage, value, probability, close_date, position
- `activity`: id, type, contact_id or deal_id, description, happened_at, follow_up_date (nullable), done
- `stage_change`: id, deal_id, from_stage (null when the deal is added), to_stage, changed_at

`stage_change` rows feed timelines, recent activity and the funnel. The row for a newly added deal is used only by the funnel and is not shown.

`position` orders cards within a column. New deals, and deals whose stage is changed in the form, go to the bottom of the column. Deletes and their knock-on effects are written out in code, in one transaction.

The database is filled with sample data only when it is first created, so deleting everything does not bring it back. Reset empties and refills the tables without removing the file, which Windows would block while the app is running. Migrations are left for the move to Supabase; until then, a schema change needs a reset.

### API

All under `/api`, JSON in and out. Invalid input returns 422 with a message the form can show.

| Route | Purpose |
|---|---|
| `GET, POST /organizations`, `/contacts`, `/deals` | list and add |
| `GET, PUT, DELETE /{type}/{id}` | one record, with its linked records on `GET` |
| `GET /{type}/{id}/delete-impact` | counts for the confirm dialog |
| `GET /contacts/{id}/timeline`, `/deals/{id}/timeline` | timelines |
| `POST /activities`, `PUT, DELETE /activities/{id}` | log, edit, mark done, delete |
| `POST /deals/{id}/move` | `{stage, position}` from the board |
| `GET /dashboard` | all dashboard figures |

Lists are returned whole; search, sort and filter happen in the browser, which is plenty for one person's data.

### Screens

A sidebar holds the five sections. Each record has its own page and address. Adding and editing happen in a dialog.

| Screen | Contents |
|---|---|
| Dashboard | See below |
| Organizations | Table: name, industry, website, contacts, open deals |
| Organization page | Details, contacts table, deals table |
| Contacts | Status filter; table: name, organization, job title, email, status |
| Contact page | Details, organization, their deals, timeline with "Log activity" |
| Deals | Table: name, organization, stage, value, probability, close date |
| Deal page | Details, timeline with "Log activity" |
| Pipeline | Six columns; each card shows name, organization, value, probability and close date |

Screens with nothing to show say so and offer the add button. A failed save shows a message and puts the screen back to what is stored.

**Dashboard**, top to bottom:

1. Four figures: open pipeline value, expected revenue, revenue won this month, overdue follow-ups.
2. Line chart of revenue won per month, and bar chart of deals won per month. Both cover this month and the 11 before, by close date, with empty months shown as zero.
3. Pipeline by stage (open value and expected revenue for each), and the sales funnel from New to Won.
4. Follow-ups (overdue first, then upcoming, each with a done button), and the 10 latest activities and stage changes.

**Pipeline board.** A card can be dropped anywhere in a column, including the empty space below the last card. It moves at once and the totals update with it; the move is then saved. Each column header has its count, total, expected revenue and an add button. The board header has the total and expected revenue of open deals. Six columns share the width, and the board scrolls sideways if they do not fit.

### Look

The dashboard and pipeline follow mockup A (`docs/mockups/a-dashboard.png` and `a-pipeline.png`). Beyond what is listed above, it shows the 12-month totals over the two charts, the change since last month and small graphics in the four figures, the pipeline by stage as a donut, and the share carried from each funnel stage to the next.

- Page `#F0F4F5`; white panels with rounded corners, no outlines, no single-edge borders.
- Text in Midnight `#073B4C`. Instrument Sans for headings and body, JetBrains Mono for numbers and money, Instrument Serif only for a short tagline.
- Primary buttons Sea Green with Midnight text. Delete buttons in Raspberry.
- No gradient fills, apart from at most a faint one under the line chart.
- Plain, short labels, no exclamation marks. Money is shown as `$12,500`.

| Use | Fill | Small text |
|---|---|---|
| New | `#06D6A0` | `#036B50` |
| Qualified | `#FFC145` | `#8A5A00` |
| Proposal | `#F78C6B` | `#A8431F` |
| Negotiation | `#118AB2` | `#0C6A8A` |
| Won | `#036B50` | `#036B50` |
| Lost | `#9AAAB1` | `#4F6670` |
| Late, overdue | `#EF476F` | `#B81E47` |

Colour is never the only signal: stages are named, and late and overdue items carry a word as well.

### Sample data

About 12 organizations across several industries, 30 contacts at all three statuses, and 40 deals covering every stage: won and lost ones spread over the past 12 months, open ones closing in the coming months and a few late. Activities include overdue and upcoming follow-ups. Deals have a matching history of stage changes so the funnel is realistic. The data is fixed (not random) and its dates are relative to today.

## Testing and acceptance

- **pytest**: rules D1 to D7, each delete case, timelines, dashboard figures, move and ordering, seeding and reset.
- **Vitest**: money and date formatting, late and overdue logic in the display, table filtering, board totals during a move.
- **Playwright**: one test or more for each of success criteria 1 to 6, against a separate database and ports.
- **By hand**: criteria 7 and 8. Someone goes through every section and action in a real browser, checks each screen by eye and confirms the console has no errors.

The MVP is done when all eight success criteria in `intent.md` pass. `docs/STATUS.md` then says how to install and run it.
