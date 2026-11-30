# Plain content page class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `plain content page`: `/en/about-ayokoding` and `/id/belajar`, 12 rows (2 routes, 3 widths, light and dark).

Plain pages render through the lesson template: the new app has no separate plain-page template. This is recorded as
P6C-03.

## Result: far below RED in mean; `/id/belajar` at 375 still above RED

| Stage (run file)                                    | Mean ratio | Regions |
| --------------------------------------------------- | ---------: | ------: |
| RED baseline (`red-baseline-report.md`)             |      0.243 |   26320 |
| Final before this round (`final-report.md`)         |      0.143 |   24013 |
| Head3, committed head 643a53bac (`head3-report.md`) |      0.083 |    3351 |

## Per-route, per-width, RED to head3 (light; dark in brackets)

| Route               | Width | RED ratio |   Head3 ratio | Head3 regions | Heights (old and new, head3) |
| ------------------- | ----: | --------: | ------------: | ------------: | ---------------------------- |
| /en/about-ayokoding |   375 |     0.230 | 0.070 [0.067] |     322 [349] | 375x4132 and 375x3927        |
| /en/about-ayokoding |   768 |     0.279 | 0.066 [0.065] |     391 [393] | 768x3196 and 768x3035        |
| /en/about-ayokoding |  1280 |     0.168 | 0.077 [0.076] |     371 [377] | 1280x2516 and 1280x2355      |
| /id/belajar         |   375 |     0.158 | 0.234 [0.222] |     247 [253] | 375x835 and 375x967          |
| /id/belajar         |   768 |     0.353 | 0.037 [0.034] |     162 [159] | same                         |
| /id/belajar         |  1280 |     0.275 | 0.025 [0.023] |     167 [160] | same                         |

The RED column is the light-theme value from the per-route table of the earlier plain diff, which the RED baseline
report also contains.

## Reading

- `/en/about-ayokoding` is below RED at 375, 768, and 1280 in both themes (P6C-06 closed).
- `/id/belajar` is below RED at 768 and 1280 but above RED at 375: 0.234 light against RED 0.158 (P6C-07 open). Its
  heights differ at 375 only (old 835, new 967), so the 375 gap is a height difference of 132px. The cause of that
  height difference is not diagnosed in this round.

## Limits

- Whole-page capture, so the plain-page body and chrome are not separated from the sidebar and breadcrumb changes.
- The 375 gap on `/id/belajar` is not diagnosed; captures are deleted after each run.

## Residual rows

P6C-02 (heights), P6C-03 (structure and template), and P6C-07 (`/id/belajar` at 375) in
`evidence/P6-Harness/design-parity-exceptions.md`. P6C-06 is closed.
