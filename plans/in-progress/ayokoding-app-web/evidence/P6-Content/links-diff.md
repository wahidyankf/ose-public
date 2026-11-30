# Breadcrumbs and previous and next links: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.

As with the sidebar and TOC, the harness has no class for breadcrumbs or previous and next links. They are regions in the
lesson, section, and plain-page classes. This file reports those classes at the links stage (`links-report.md`) and the
final state (`final-report.md`). The two runs have identical class means, so the search-dialog change did not move any
captured page.

## Stage values

| Class         | RED (`red-baseline-report.md`) | Links stage (`links-report.md`) | Final (`final-report.md`) | Regions RED to final |
| ------------- | -----------------------------: | ------------------------------: | ------------------------: | -------------------: |
| lesson        |                          0.318 |                           0.348 |                     0.348 |         4872 to 4449 |
| section index |                          0.367 |                           0.243 |                     0.243 |         2200 to 2253 |
| plain content |                          0.243 |                           0.143 |                     0.143 |       26320 to 24013 |

## What the breadcrumbs and links change in the new app

- The breadcrumb trail is `breadcrumbTrail` and `folderLabel` in `apps/ayokoding-web/internal/web/breadcrumbs.go`. It
  reads Home and Browse, then one crumb per folder of the slug, leaving out the current page. The labels follow the old
  app's `buildBreadcrumbs` (`apps/ayokoding-www/src/app/[locale]/(content)/[...slug]/page.tsx`). Proved by
  `breadcrumbs_test.go` (RED `c3-red-unit-breadcrumbs.raw.txt`).
- The previous and next links are in `lesson.html` as `data-lesson-nav`, `data-prev`, and `data-next`, with the title of
  each neighbour. The titles come from `neighbors` in `server.go`, proved by `neighbors_test.go`.
- The id-locale labels are "Sebelumnya" and "Selanjutnya". The old app's `translations.ts` uses the same words for `id`,
  so this is not a residual.
- A breadcrumb section crumb reads the folder name, "Learning", not the fixture's section title. The change is recorded
  as a binding decision in `evidence/P6-Content/c2-gherkin.md`.

## Limits

- Whole-page capture. The breadcrumb and link regions are not separated from the sidebar and section changes.
- The old app's `showCurrent` path-context breadcrumb is not implemented here (P6C-08).

## Residual rows

P6C-08 (path-context breadcrumb). The class-level residuals are P6C-01, P6C-02, P6C-03, and P6C-05 to P6C-07, listed in
the per-class diff files. In `evidence/P6-Harness/design-parity-exceptions.md`, all pending.
