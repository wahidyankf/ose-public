# Design parity: Learn home (P6-Learn)

Measured by `ayokoding-web-fe-e2e:test:e2e:design-parity` at tolerance 1, baseline mode, English route samples.
The full GREEN report is `evidence/P6-Learn/green-home-report.md`. RED is the HEAD baseline before the P6-Learn changes.

Page heights are the GREEN heights (old and new) reported by the pixel tool.

| Route     | Width | Theme | RED ratio | GREEN ratio | RED regions | GREEN regions | GREEN page heights (old and new) | Against RED |
| --------- | ----: | ----- | --------: | ----------: | ----------: | ------------: | -------------------------------- | ----------- |
| /en/learn |   375 | light |     0.852 |       0.215 |         324 |          1626 | 375x3657 and 375x3309            | below RED   |
| /en/learn |   375 | dark  |     0.850 |       0.211 |         331 |          1674 | 375x3657 and 375x3309            | below RED   |
| /en/learn |   768 | light |     0.792 |       0.335 |         381 |          2278 | 768x3111 and 768x2411            | below RED   |
| /en/learn |   768 | dark  |     0.791 |       0.334 |         387 |          2333 | 768x3111 and 768x2411            | below RED   |
| /en/learn |  1280 | light |     0.720 |       0.167 |         669 |          1979 | 1280x2327 and 1280x2139          | below RED   |
| /en/learn |  1280 | dark  |     0.720 |       0.166 |         680 |          2041 | 1280x2327 and 1280x2139          | below RED   |

Reading: every row is below its RED ratio at 375, 768, and 1280 in both themes, so the class is at or below RED. No row is at the noise floor (tolerance 1), and the page heights differ at all three widths, with the old page taller in each (375: 3657 against 3309; 768: 3111 against 2411; 1280: 2327 against 2139). The remaining differences are recorded as residual rows P6L-01 in `../../evidence/P6-Harness/design-parity-exceptions.md`.
