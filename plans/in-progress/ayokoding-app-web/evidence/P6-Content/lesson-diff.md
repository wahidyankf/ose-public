# Lesson class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `lesson`: `/en/learn/courses/accounting-foundations/drilling/overview`, 6 rows (widths 375, 768, 1280 by light and
dark). Pixel ratio is the old-versus-new difference; lower is closer. Regions is the count the pixel tool reported.

## Result: not at parity, and worse on the ratio

| Stage (run file)                                                     | Mean ratio | Regions |
| -------------------------------------------------------------------- | ---------: | ------: |
| RED baseline (`red-baseline-report.md`)                              |      0.318 |    4872 |
| Lesson GREEN, first run (`lesson-run-1-report.md`)                   |      0.363 |       - |
| Lesson GREEN, rerun after the phone sidebar fix (`lesson-report.md`) |      0.384 |    4861 |
| Section GREEN (`section-report.md`)                                  |      0.345 |    4684 |
| Sidebar and TOC (`nav-aids-report.md`)                               |      0.352 |    4090 |
| Breadcrumbs and links (`links-report.md`)                            |      0.348 |    4449 |
| Final, search CSS included (`final-report.md`)                       |      0.348 |    4449 |

Labelling note: the summary of the earlier session gave 0.384 for the first attempt. The file timestamps show 0.363 at
23:43 (`lesson-run-1-report.md`) and 0.384 at 23:49 (`lesson-report.md`, the rerun). The raw log of the first run was
overwritten by the rerun, so its raw output is lost. The table uses the file values.

## Per-row, RED to final

| Width | Theme | RED ratio | Final ratio | RED regions | Final regions | Heights (final, as the report prints them) |
| ----: | ----- | --------: | ----------: | ----------: | ------------: | ------------------------------------------ |
|   375 | light |     0.278 |       0.332 |         534 |           416 | 375x1356 and 375x1094                      |
|   375 | dark  |     0.275 |       0.329 |         550 |           428 | 375x1356 and 375x1094                      |
|   768 | light |     0.317 |       0.348 |         982 |           959 | 768x1530 and 768x1147                      |
|   768 | dark  |     0.315 |       0.346 |         993 |           972 | 768x1530 and 768x1147                      |
|  1280 | light |     0.361 |       0.367 |         898 |           830 | 1280x1530 and 1280x1055                    |
|  1280 | dark  |     0.360 |       0.366 |         915 |           844 | 1280x1530 and 1280x1055                    |

Every row's ratio rose, and every page height still differs. Regions fell by 423 across the six rows, so the number of
differing regions fell while the share of the page that differs rose. The cause of the rise is not diagnosed here.

## Structure

Every lesson row still reports a structural difference (landmarks and headings). Heights differ in all six rows.

## Limits

- The harness is whole-page. Regions do not isolate the sidebar, TOC, breadcrumb, or progress control, so this file
  does not attribute the ratio change to any one region.
- Captures are deleted at the end of each run. The cause of the ratio rise is therefore not diagnosed from images.
  Reviewing it needs a fresh capture of the two lesson pages, which is an owner or Phase 6 gate step.

## Residual rows

P6C-01 (ratio above RED at every width), P6C-02 (heights differ), P6C-03 (structure), P6C-04 (article width), in
`evidence/P6-Harness/design-parity-exceptions.md`. All are pending.
