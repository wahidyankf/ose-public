# C1 start: P6-Pages

- Worktree: `worktrees/ayokoding-app-web` (the one worktree this plan declares). Branch `ayokoding-web-p6-pages`, based on
  `origin/main` at `ea3cecfb6` (`feat(ayokoding-web): match the old Learn pages (P6-Learn) (#814)`). HEAD equals
  `origin/main` at the start of this unit.
- Ledger: the Delivery Branch Inventory still listed P6-Learn as active with local commits only. PR #814 is merged at
  `ea3cecfb6` with reviewed head `a9dfcf7229cd378718587c5458cc4f8c354746bc` (read with `gh pr view`). That row is now
  delivered, and the P6-Pages row is active (mode `delivery`). The P6-Learn C6 box is left as written: its PR is merged,
  and the box is the owner's record to tick.
- Pre-existing working-tree changes not made by this unit: `.serena/project.yml` is modified and
  `apps/ayokoding-www/AGENTS.md` is untracked. Neither is staged or committed. `apps/ayokoding-www` is not modified by
  this unit. The harness run makes the old dev server rewrite `apps/ayokoding-www/next-env.d.ts`; it is restored with
  `git checkout` after each run.
- Harness: the RED run is `ayokoding-web-fe-e2e:test:e2e:design-parity` with `DESIGN_PARITY_MODE=baseline` and
  `DESIGN_PARITY_TOLERANCE=1` (the measured noise floor, `evidence/P6-Harness/noise-floor.md`), on `HEAD` before any
  P6-Pages change. It ran under `./hippo run --class ephemeral --resource-tier heavy` as the only job, after the
  wait loop reported an idle HIPPO.

## Source reading (old app, by name)

- Landing: `apps/ayokoding-www/src/app/[locale]/page.tsx` renders `features/app-shell/shell/landing.tsx`: the `Hero`
  (one h1, intro, up to four career `PathCard`s, three path links), the "Explore" section cards, and `ToolsTeaser`.
- Browse: `app/[locale]/(content)/browse/page.tsx` renders `features/content/shell/browse-index.tsx`: a `Home > Browse`
  breadcrumb, an h1 at `text-4xl`, the intro, and a three-column grid of `SectionCard`s.
- Tools index: `app/[locale]/tools/page.tsx`: a plain `div` with an h1 and a list of two links, each with a description
  paragraph. It is not a card grid.
- AI benchmark: `tools/ai-benchmark/benchmark-content.tsx`, a client component: header with the subtitle, last-updated
  line and methodology jump, substitute finder, filters, tier map or benchmark tier map, insufficient and no-consensus
  lists, model table, methodology, and sources.
- Calculator: `tools/cost-of-living-calculator/calculator-content.tsx`, a client component with tabs, geography
  filters, controls, cost-of-living, savings, and minimum-role tables, city detail, and a breadcrumb.
- 404: `app/[locale]/(content)/not-found.tsx`: an h2 "Page Not Found", the text "The page you are looking for does not
  exist or has been moved.", and a "Go Home" button, all in English for both locales. It sits inside the content layout,
  so it keeps the sidebar.
- 500: `app/[locale]/(content)/error.tsx`, a client error boundary: an h2 "Something went wrong", the text "An error
  occurred while rendering this content.", and a "Try again" button. It is shown only when a render throws.

The new app: `entrypages.go` (`handleHome`, `handleBrowse`, `handleTools`), `server.go` (`handleBenchmark`,
`handleCalculator`, `notFound`, `serverError`), and the templates `home.html`, `browse.html`, `tools.html`,
`benchmark.html`, `calculator.html`, `notfound.html`, `card.html`, and the fragments `benchmark-fragment.html` and
`calculator-fragment.html`.

## Gap to record before GREEN: the 500 page

The new app's 500 is `serverUnavailableHTML` (`Unavailable`, "Try again later."), written only when the catalog is down.
The real-corpus harness serves a healthy catalog, and no route on either site returns a 500 on the real corpus. The
harness therefore has no 500 page-class sample, and the 500 cannot be captured the way the other classes are. The
residual is recorded as a P6-Pages exceptions row, with the reason, when the GREEN steps are done. No harness threshold
changes.

## RED result

`red-baseline-run.raw.txt`: 145 passed, EXIT=0 (the design-parity report is the RED proof, as in P6-Shell). The
P6-Pages classes are 72 rows: landing (12 rows, en and id), browse (12), tools index (12), AI benchmark (12),
calculator (12), and not found (12, sampled at `/{locale}/learn/courses/not-a-real-parity-page`). The per-cell ratios
are in `red-pages-rows.md`. Class means at RED, light and dark at 375, 768, and 1280:

| Class        | Mean ratio at RED (12 rows) | Maximum ratio at RED |
| ------------ | --------------------------: | -------------------: |
| landing      |                       0.599 |                0.804 |
| browse       |                       0.354 |                0.573 |
| tools index  |                       0.063 |                0.109 |
| AI benchmark |                       0.743 |                0.797 |
| calculator   |                       0.763 |                0.959 |
| not found    |                       0.233 |                0.357 |

Each RED cell is the bar for the "at or below RED" rule. The noise floor is 1 per channel, and no P6-Pages row is at the
noise floor at RED.
