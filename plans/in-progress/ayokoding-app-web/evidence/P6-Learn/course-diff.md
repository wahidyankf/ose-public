# Design parity: Course landing (P6-Learn)

Measured by `ayokoding-web-fe-e2e:test:e2e:design-parity` at tolerance 1, baseline mode, English route samples.
The full GREEN report is `evidence/P6-Learn/green-course-report.md`. RED is the HEAD baseline before the P6-Learn changes.

Page heights are the GREEN heights (old and new) reported by the pixel tool.

| Route                                    | Width | Theme | RED ratio | GREEN ratio | RED regions | GREEN regions | GREEN page heights (old and new) | Against RED |
| ---------------------------------------- | ----: | ----- | --------: | ----------: | ----------: | ------------: | -------------------------------- | ----------- |
| /en/learn/courses/accounting-foundations |   375 | light |     0.433 |       0.327 |         307 |           275 | 375x1315 and 375x1513            | below RED   |
| /en/learn/courses/accounting-foundations |   375 | dark  |     0.332 |       0.229 |         399 |           358 | 375x1315 and 375x1513            | below RED   |
| /en/learn/courses/accounting-foundations |   768 | light |     0.526 |       0.283 |         583 |           640 | 768x1498 and 768x1307            | below RED   |
| /en/learn/courses/accounting-foundations |   768 | dark  |     0.411 |       0.215 |         742 |           691 | 768x1498 and 768x1307            | below RED   |
| /en/learn/courses/accounting-foundations |  1280 | light |     0.563 |       0.330 |         603 |           630 | 1280x1498 and 1280x1187          | below RED   |
| /en/learn/courses/accounting-foundations |  1280 | dark  |     0.442 |       0.263 |         773 |           685 | 1280x1498 and 1280x1187          | below RED   |

Reading: all six rows are below RED at 375, 768, and 1280 in both themes. No row is at the noise floor (tolerance 1), so the class proof is not claimed. The page height differs at every width: the new page is taller at 375 (1513 against 1315) and shorter at 768 (1307 against 1498) and 1280 (1187 against 1498). The remaining differences are recorded as residual row P6L-03 in `../../evidence/P6-Harness/design-parity-exceptions.md`.
