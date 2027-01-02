# Plan: dark mode

## Files that change

Dark mode is a second set of values for the color tokens, chosen by `data-theme="dark"` on `<html>`. The backend does not change, and there are no new dependencies.

### Tokens that do two jobs

Some colors are used both for things that change with the mode and for things that don't. These are split first.

| Today | Used for | Becomes |
|---|---|---|
| `--white` | panel surfaces, and text on dark fills | `--surface` (changes), `--on-danger` and `--tip-text` |
| `--ink` | text, tooltip and badge backgrounds, logo, primary button text | `--ink` (changes), `--tip` (changes), `--midnight` (stays) |
| `--raspberry-ink` | small text, and the delete button's background | `--raspberry-ink` (changes), `--danger` (stays) |
| `#036b50` | small text (`--sea-green-ink`), and the Won fill | `--sea-green-ink` (changes), `--won` (stays) |

### App

| File | Change |
|---|---|
| `frontend/src/styles/tokens.css` | The split above. Tokens for every color now written elsewhere: tints, late background, grid, ring track, bars, chart line, drag outline, dialog backdrop, shadow color, avatar pairs. A dark block with their dark values and `color-scheme: dark`. |
| `frontend/src/styles/app.css` | Use tokens only. Style the toggle, and move `margin-top: auto` from the tagline to it. Style the five avatar tints. Replace the `[fill="#fff"]` selector with a class. Hover darkens in light mode and lightens in dark. |
| `frontend/index.html` | A short script in `<head>` that applies a stored dark choice before anything is drawn. |
| `frontend/src/components/ThemeToggle.tsx` | New. The button, and switching and storing the mode. |
| `frontend/src/components/Layout.tsx` | Add the toggle above the tagline. The logo uses `--midnight`. |
| `frontend/src/components/Avatar.tsx` | Pick a tint class in place of setting hex colors. |
| `frontend/src/components/ProbabilityRing.tsx` | Ring track from a token. |
| `frontend/src/components/RecordHeader.tsx` | Rename the `white` button class to `raised`, as it is black in dark mode. |
| `frontend/src/lib/stages.ts` | Fills point at tokens. Delete `ink`, which nothing uses. |
| `frontend/src/charts/RevenueLine.tsx`, `DealsBars.tsx`, `Sparkline.tsx`, `StageDonut.tsx` | Colors from tokens. |

### Tests

| File | Change |
|---|---|
| `frontend/src/components/ThemeToggle.test.tsx` | New. |
| `frontend/src/styles/tokens.test.ts` | New. |
| `frontend/src/test/contrast.ts` | New. The contrast calculation, shared by the unit and end-to-end tests. |
| `frontend/src/charts/charts.test.tsx` | The donut's slices are expected in token colors. |
| `frontend/src/components/Avatar.test.tsx` | Compare tint classes, not hex colors. |
| `frontend/src/App.test.tsx` | The toggle is in the sidebar. |
| `e2e/theme.spec.ts` | New. |
| `e2e/restart.spec.ts` | The choice survives a restart and a reset. |
| `e2e/screens.spec.ts` | Take every picture in dark mode too. |

### Docs

- `docs/STATUS.md`: what was done.
- `docs/changes/dark-mode/`: four screenshots (dashboard and pipeline, light and dark, 1440px wide).

`docs/spec.md` is already updated.

## Order of work

### Phase 1: record how light mode looks

Before any other change, add a temporary `e2e/baseline.spec.ts` that compares every screen and dialog, at 1280px and 1440px wide, with `threshold: 0`, so that any change of color fails. Record the pictures from today's code. The spec and its pictures are never committed.

Done when it passes twice in a row on unchanged code.

### Phase 2: move colors into tokens

Split the tokens and move every color into `tokens.css`. Light mode only, with nothing visibly different. Update the chart and avatar tests, and add the test that no color is written outside `tokens.css`.

Done when the baseline comparison passes and `npm run check:quick` passes.

### Phase 3: dark values and the toggle

Add the dark block, the toggle and the script in `index.html`, with their unit tests and the toggle's end-to-end tests.

Done when `npm run check` passes, and the baseline comparison passes with the toggle hidden.

### Phase 4: every screen in dark mode

Add the dark screenshots, the on-screen contrast test and the restart test. Look through every screenshot. Then use the app in Chrome in dark mode: dialogs, chart tooltips, date pickers, drop-downs, the search box, hovering, dragging a card, and the empty and error messages. Adjust the dark values.

Done when the new tests pass and every screen has been looked at.

### Phase 5: finish

Run `npm run check` and the baseline comparison a last time. Copy the four screenshots into `docs/changes/dark-mode/`, delete the baseline spec and its pictures, and update `docs/STATUS.md`.

## Risks

| Risk | What we do about it |
|---|---|
| A token changes with the mode where it shouldn't, such as white text on the delete button turning black. | Split the tokens in phase 2, before any dark value exists. Contrast tests cover the pairs. |
| A token has no dark value and silently keeps the light one. | A unit test requires a dark value for each color token, or its name on a list of those that stay the same. |
| `app.css` finds the revenue chart's label by `fill="#fff"`. With a token there, the rule stops matching and the label disappears into its box, in light mode too. | Use a class. |
| Light mode changes by accident. | The baseline comparison. It does not see hover, tooltips or dragging, so those are checked by hand. |
| The sample data's dates follow today's date, so the baseline goes stale overnight. | Compare on the same day. Otherwise record it again from a checkout of the code before this change. |
| In development the styles arrive with the JavaScript, so a dark reload would flash white. | The script in `<head>` sets `color-scheme: dark` before the first paint. It repeats the storage name used by the toggle, and an end-to-end test covers both. |
| Black dialogs and cards are hard to tell apart on dark: shadows hardly show and outlines are not allowed. | A lighter, Midnight-tinted backdrop behind dialogs, and a column color between the page and the cards. Judge from the screenshots. |
| Some colors are the browser's own, such as the search box's placeholder, and no token reaches them. | `color-scheme: dark` covers date pickers, drop-downs and scroll bars. Check the placeholder in phase 4; if it is too faint, give it a token whose light value is today's gray. |
| The contrast tests miss something: the token test sees only listed pairs, and the on-screen test skips chart text and hover states. | Chart text and tooltip pairs are listed in the token test, and the rest is checked by hand. |
| The toggle is off screen on long pages such as the dashboard, because the bottom of the sidebar is the bottom of the page. | Built as the intent says. If it should stay in view, it moves under the Pipeline link, and the intent and spec change with it. |
| Light mode has two colors below 4.5:1 today: the "expected" line on board columns and the faded "$" on large figures. | Left as they are, because light mode does not change. The contrast tests run in dark mode. |

## Proof

### Unit tests (Vitest)

| File | Proves |
|---|---|
| `ThemeToggle.test.tsx` | In light mode the button reads "Dark mode". Pressing it sets dark mode, stores the choice and reads "Light mode". Pressing again goes back and stores light. On a page already dark it reads "Light mode". |
| `tokens.test.ts` | Each dark text and background pair has at least 4.5:1. Each color token has a dark value or is listed as the same in both modes. No color is written in `frontend/src` outside `tokens.css`, test files aside. |
| `App.test.tsx` | The toggle is in the sidebar, including at an unknown address. |
| `charts.test.tsx`, `Avatar.test.tsx` | Stage colors and avatar tints still behave as before. |

The 80% coverage limit stays as it is.

### End-to-end tests (Playwright)

| Test | Proves |
|---|---|
| Light by default | The app opens light, even when the computer is set to dark. |
| Toggle and reload | The toggle changes the page's colors, and both choices are remembered after a reload. |
| Every page | The toggle is on each section, each record page and an unknown address. |
| No flash | With the app's script held back, a dark reload is already dark. |
| Contrast on screen | In dark mode, the text on each screen and dialog has at least 4.5:1 with its background, or 3:1 if large. Chart text and disabled buttons are left out. |
| Restart and reset (`restart.spec.ts`) | The choice survives restarting the app and `npm run seed`. |
| Screenshots (`screens.spec.ts`) | Every screen is pictured in both modes, to check by eye. |

### Success criteria

1. `npm run check` passes: phase 5.
2. The toggle works and is remembered after a reload: "Toggle and reload".
3. Screenshots of the dashboard and pipeline in both modes: saved in this folder in phase 5.

"Light mode looks exactly as it does today" is proved by the baseline comparison.
