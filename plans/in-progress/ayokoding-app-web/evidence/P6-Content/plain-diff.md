# Plain content page class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `plain content page`: `/en/about-ayokoding` and `/id/belajar`, 12 rows (2 routes, 3 widths, light and dark).

Plain pages render through the lesson template: the new app has no separate plain-page template. This is recorded as
P6C-03.

## Result: improved in mean, mixed by route

| Stage (run file)                          | Mean ratio | Regions |
| ----------------------------------------- | ---------: | ------: |
| RED baseline (`red-baseline-report.md`)   |      0.243 |   26320 |
| Lesson stage (`lesson-report.md`)         |      0.215 |   25086 |
| Section stage (`section-report.md`)       |      0.130 |   24553 |
| Sidebar and TOC (`nav-aids-report.md`)    |      0.136 |   27672 |
| Breadcrumbs and links (`links-report.md`) |      0.143 |   24013 |
| Final (`final-report.md`)                 |      0.143 |   24013 |

## Per-route, per-width, RED to final (light theme; dark follows the same pattern)

| Route               | Width | RED ratio | Final ratio | Final heights (as printed) |
| ------------------- | ----: | --------: | ----------: | -------------------------- |
| /en/about-ayokoding |   375 |     0.230 |       0.247 | 375x4132 and 375x4040      |
| /en/about-ayokoding |   768 |     0.279 |       0.161 | 768x3196 and 768x3148      |
| /en/about-ayokoding |  1280 |     0.168 |       0.122 | 1280x2516 and 1280x2496    |
| /id/belajar         |   375 |     0.158 |       0.268 | 375x835 and 375x996        |
| /id/belajar         |   768 |     0.353 |       0.043 | same                       |
| /id/belajar         |  1280 |     0.275 |       0.029 | same                       |

Dark rows move with the light rows, within 0.012 of the light value in every case (see the report for exact values).

`/id/belajar` at 768 and 1280 is low (pixel ratio 0.043 and 0.029 at per-channel tolerance 1). Its 375 rows rose
from 0.158 to 0.268, and its heights differ at 375 only. `/en/about-ayokoding` improved at 768 and 1280 and
rose slightly at 375. Heights at 375 differ for both routes.

## Limits

- Whole-page capture, so the plain-page body and chrome are not separated from the sidebar and breadcrumb changes.
- The 375 rise on `/id/belajar` is not diagnosed; captures are deleted after each run.

## Residual rows

P6C-02 (heights), P6C-03 (structure and template), P6C-06 (about-ayokoding at 375), and P6C-07 (belajar at 375) in
`evidence/P6-Harness/design-parity-exceptions.md`. All are pending.
