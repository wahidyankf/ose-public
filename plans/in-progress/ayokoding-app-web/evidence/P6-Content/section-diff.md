# Section index class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `section index`: `/en/learn/courses/accounting-foundations/drilling`, 6 rows (widths 375, 768, 1280 by light and
dark).

## Result: at or below RED at every width and theme; heights and structure still differ

| Stage (run file)                                    | Mean ratio | Regions |
| --------------------------------------------------- | ---------: | ------: |
| RED baseline (`red-baseline-report.md`)             |      0.367 |    2200 |
| Section GREEN (`section-report.md`)                 |      0.240 |    2062 |
| Final before this round (`final-report.md`)         |      0.243 |    2253 |
| Head3, committed head 643a53bac (`head3-report.md`) |      0.236 |    1569 |

Head3 is the committed head after the lesson and breadcrumb fixes. Its section row ratios, RED to head3:

| Width | Theme | RED ratio | Head3 ratio | RED regions | Head3 regions | Heights (head3)    |
| ----: | ----- | --------: | ----------: | ----------: | ------------: | ------------------ |
|   375 | light |     0.087 |       0.077 |         177 |           147 | same               |
|   375 | dark  |     0.077 |       0.067 |         185 |           152 | same               |
|   768 | light |     0.518 |       0.298 |         459 |           322 | 768x1530 and 1147  |
|   768 | dark  |     0.518 |       0.296 |         460 |           316 | 768x1530 and 1147  |
|  1280 | light |     0.502 |       0.339 |         457 |           317 | 1280x1530 and 1055 |
|  1280 | dark  |     0.503 |       0.339 |         462 |           315 | 1280x1530 and 1055 |

All six rows are at or below RED. The 768 and 1280 rows fell by about 0.2 in ratio. Heights at 375 match the old app;
heights at 768 and 1280 still differ (old sticky sidebar overflow, see `lesson-diff.md` cause 3).

## Limits

- Whole-page capture. The section change is not isolated from the sidebar and breadcrumb changes in this file.
- The page is still above the noise floor (tolerance 1) in every row; "at or below RED" is the only claim made here.

## Residual rows

P6C-02 (heights at 768 and 1280, the old sidebar overflow) and P6C-03 (structure) in
`evidence/P6-Harness/design-parity-exceptions.md`. P6C-05 (section ratio at 375 above RED) is closed by head3: 0.077
light and 0.067 dark, against RED 0.087 and 0.077.
