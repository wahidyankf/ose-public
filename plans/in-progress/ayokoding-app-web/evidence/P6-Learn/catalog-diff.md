# Design parity: Course catalog (P6-Learn)

Measured by `ayokoding-web-fe-e2e:test:e2e:design-parity` at tolerance 1, baseline mode, English route samples.
The full GREEN report is `evidence/P6-Learn/green-catalog-report.md`. RED is the HEAD baseline before the P6-Learn changes.

Page heights are the GREEN heights (old and new) reported by the pixel tool.

| Route             | Width | Theme | RED ratio | GREEN ratio | RED regions | GREEN regions | GREEN page heights (old and new) | Against RED |
| ----------------- | ----: | ----- | --------: | ----------: | ----------: | ------------: | -------------------------------- | ----------- |
| /en/learn/courses |   375 | light |     0.370 |       0.453 |       15415 |         11673 | 375x32817 and 375x36576          | above RED   |
| /en/learn/courses |   375 | dark  |     0.204 |       0.296 |       17913 |         14512 | 375x32817 and 375x36576          | above RED   |
| /en/learn/courses |   768 | light |     0.586 |       0.665 |       14320 |          9016 | 768x23196 and 768x19350          | above RED   |
| /en/learn/courses |   768 | dark  |     0.154 |       0.320 |       25682 |         20507 | 768x23196 and 768x19350          | above RED   |
| /en/learn/courses |  1280 | light |     0.707 |       0.534 |       13764 |         11429 | 1280x14150 and 1280x13720        | below RED   |
| /en/learn/courses |  1280 | dark  |     0.470 |       0.194 |       21711 |         21811 | 1280x14150 and 1280x13720        | below RED   |

Reading: four of the six rows are above RED (375 light and dark, 768 light and dark), and the two 1280 rows are below RED. This class is not at or below RED at every width and theme, so it does not meet the at-or-below-RED rule the P6-Content class set. The difference is recorded as residual row P6L-02 in `../../evidence/P6-Harness/design-parity-exceptions.md`, with the owner decision pending.
