# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section. The toggle is an icon and label at the bottom of the sidebar, just above the tagline.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- The choice is stored in the browser, so it survives reloads, restarts and `npm run seed`. Another browser starts in light mode. The backend does not change.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md. spec.md gives no numbers, so dark mode is held to WCAG AA: 4.5:1 for small text and 3:1 for large text. An automated test checks the dark color pairs.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
