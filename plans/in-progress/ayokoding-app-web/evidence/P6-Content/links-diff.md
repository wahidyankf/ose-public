# Breadcrumbs and previous and next links: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.

As with the sidebar and TOC, the harness has no class for breadcrumbs or previous and next links. They are regions in the
lesson, section, and plain-page classes. The class values below are from the harness on the committed head.

## Stage values

| Class         | RED (`red-baseline-report.md`) | Final before this round (`final-report.md`) | Head3, committed head 643a53bac (`head3-report.md`) | Regions RED to head3 |
| ------------- | -----------------------------: | ------------------------------------------: | --------------------------------------------------: | -------------------: |
| lesson        |                          0.318 |                                       0.348 |                                               0.380 |         4872 to 4213 |
| section index |                          0.367 |                                       0.243 |                                               0.236 |         2200 to 1569 |
| plain content |                          0.243 |                                       0.143 |                                               0.083 |        26320 to 3351 |

Head3 values are class means over the rows of each class (lesson 6 rows, section 6, plain 12).

## What changed in the breadcrumb (this round)

- Path-context trail (P6C-08, closed): `breadcrumbPathTrail` in `apps/ayokoding-web/internal/web/breadcrumbs.go` shows
  Home, Learn, the path title, and the current page. The current page is a non-link `span[aria-current="page"]`, as the
  old `showCurrent` crumb is. The lesson handler uses it when `?path=` names a known path. Proved by
  `TestBreadcrumbPathTrailShowsThePathAndTheCurrentPage` and `TestBreadcrumbPathTrailIsLocalised` in
  `breadcrumbs_test.go` (RED `fix-p6c08-red.raw.txt`, a build failure before the function existed; GREEN
  `fix-web-pkg-green.raw.txt`). The design-parity harness has no `?path=` route, so this crumb is not pixel-compared.
- Geometry (fixed in `643a53bac`): the trail's `ol` and `li` inherited the article's prose list margins (1.25em and
  0.5em), padding, and markers, so the trail was 34px tall at y 115 against the old 20px at y 97. A reset with
  specificity (0,2,3) in `site.css` brings it to the old 20px row. Proved by the e2e spec
  `apps/ayokoding-web-fe-e2e/tests/e2e/lesson-breadcrumb.spec.ts` (RED `fix-breadcrumb-e2e-red.raw.txt`, three browsers
  failed; GREEN `fix-breadcrumb-e2e-green.raw.txt`, three browsers passed).

## What the breadcrumb and links change in the new app

- The breadcrumb trail is `breadcrumbTrail` and `folderLabel` in `apps/ayokoding-web/internal/web/breadcrumbs.go`. It
  reads Home and Browse, then one crumb per folder of the slug, leaving out the current page. The labels follow the old
  app's `buildBreadcrumbs` (`apps/ayokoding-www/src/app/[locale]/(content)/[...slug]/page.tsx`). Proved by
  `breadcrumbs_test.go` (RED `c3-red-unit-breadcrumbs.raw.txt`).
- The previous and next links are in `lesson.html` as `data-lesson-nav`, `data-prev`, and `data-next`, with the title of
  each neighbour. The titles come from `neighbors` in `server.go`, proved by `neighbors_test.go`. The block renders only
  when a neighbour or a path exists.
- The id-locale labels are "Sebelumnya" and "Selanjutnya". The old app's `translations.ts` uses the same words for `id`,
  so this is not a residual.
- A breadcrumb section crumb reads the folder name, "Learning", not the fixture's section title. The change is recorded
  as a binding decision in `evidence/P6-Content/c2-gherkin.md`.

## Limits

- Whole-page capture. The breadcrumb and link regions are not separated from the sidebar and section changes.
- The lesson's progress chrome sits between the breadcrumb and the h1 in the old app and is not in the new app. That
  offset is the largest lesson residual (`lesson-diff.md`, cause 1), not a breadcrumb difference.

## Residual rows

None for the breadcrumb after this round. P6C-08 is closed. The class-level residuals are P6C-01 (lesson), P6C-02
(heights), and P6C-03 (structure), listed in `lesson-diff.md`, `section-diff.md`, and `plain-diff.md`.
