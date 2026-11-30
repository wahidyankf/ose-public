# Section index class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `section index`: `/en/learn/courses/accounting-foundations/drilling`, 6 rows (widths 375, 768, 1280 by light and
dark).

## Result: mixed, improved at 768 and 1280, slightly worse at 375

| Stage (run file)                          | Mean ratio | Regions |
| ----------------------------------------- | ---------: | ------: |
| RED baseline (`red-baseline-report.md`)   |      0.367 |    2200 |
| Lesson stage (`lesson-report.md`)         |      0.367 |    2200 |
| Section GREEN (`section-report.md`)       |      0.240 |    2062 |
| Sidebar and TOC (`nav-aids-report.md`)    |      0.240 |    2062 |
| Breadcrumbs and links (`links-report.md`) |      0.243 |    2253 |
| Final (`final-report.md`)                 |      0.243 |    2253 |

## Per-row, RED to final

| Width | Theme | RED ratio | Final ratio | RED regions | Final regions | Heights (final)         |
| ----: | ----- | --------: | ----------: | ----------: | ------------: | ----------------------- |
|   375 | light |     0.087 |       0.095 |         177 |           216 | same                    |
|   375 | dark  |     0.077 |       0.086 |         185 |           225 | same                    |
|   768 | light |     0.518 |       0.300 |         459 |           452 | 768x1530 and 768x1147   |
|   768 | dark  |     0.518 |       0.298 |         460 |           457 | 768x1530 and 768x1147   |
|  1280 | light |     0.502 |       0.340 |         457 |           447 | 1280x1530 and 1280x1055 |
|  1280 | dark  |     0.503 |       0.340 |         462 |           456 | 1280x1530 and 1280x1055 |

The 768 and 1280 rows fell by about 0.2 in ratio. The 375 rows rose slightly. Heights at 375 match the old app; heights at 768 and 1280 still differ.

## Limits

- Whole-page capture. The section change (the sidebar column and the article column) is not isolated from the
  breadcrumb change in this file.
- The 375 rise is not diagnosed. Captures are deleted at the end of each run.

## Residual rows

P6C-05 (375 ratio above RED; 768 and 1280 still far from the noise floor), P6C-02 (heights at 768 and 1280), and
P6C-03 (structure) in `evidence/P6-Harness/design-parity-exceptions.md`. All are pending.
