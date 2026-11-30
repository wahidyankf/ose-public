# Theme default: decision record

Decision: the new app defaults to the light theme when no theme is stored. The old app does the same, so the
theme-default difference the baseline named does not exist. No row of the exceptions file depends on it.

## Evidence

- Old app configuration: `apps/ayokoding-www/src/app/[locale]/layout.tsx` sets
  `<ThemeProvider attribute="class" defaultTheme="light" enableSystem>` (next-themes, storage key `theme`).
- New app configuration: `parseTheme` in `apps/ayokoding-web/assets/js/progress.ts` returns `dark` only for a stored
  `dark`, and `light` otherwise.
- Probe, fresh browser context with no stored `theme`, `/en` at 1280 pixels, read before any P6-Shell change
  (`local-tmp/shell/probe/out/probe.json`, key `default-theme`):
  - old: `html` class `light`, body background `lab(98.86 ...)`, which is the light `--color-background`;
  - new: `data-theme="light"` set by `progress.js`, body background `oklch(0.99 0.006 85)`, the same light token.
- The baseline report and the exceptions file said the old site renders dark with no stored theme. The probe does not
  reproduce that. The harness writes the theme explicitly for both sites (`localStorage.theme`), so no harness row
  reads the default; the baseline statement had no row behind it.
- Specs: `specs/apps/ayokoding/web/behaviours/shell/bilingual-shell.feature` AYB-041 covers only that a selected theme
  survives a reload. No spec names a default. The old www spec AYW-051 covers the light, dark, and system choices of
  its toggle.

## Consequences

- No Gherkin scenario is added for the default. The default is already the old site's default, so the harness has
  no contract to keep for it. The C2 decision for the shell is recorded in `c2-gherkin.md`.
- Residual, not styling: the old toggle is a three-item menu (Light, Dark, System), and the new toggle switches between
  light and dark. The `system` choice is absent in the new app. It is a behaviour difference, so it is recorded here,
  not in the visual exceptions. The owner decides at the Phase 6 gate whether it needs a scenario.
