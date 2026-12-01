# Design parity: paths hub and path category (P6-Learn)

Measured by `ayokoding-web-fe-e2e:test:e2e:design-parity` at tolerance 1, baseline mode, English route samples.
The full GREEN report is `evidence/P6-Learn/green-paths-report.md`. RED is the HEAD baseline before the P6-Learn changes.

| Route                   | Width | Theme | RED ratio | GREEN ratio | RED regions | GREEN regions | GREEN page heights (old and new) | Against RED |
| ----------------------- | ----: | ----- | --------: | ----------: | ----------: | ------------: | -------------------------------- | ----------- |
| /en/learn/paths         |   375 | light |     0.817 |       0.170 |         327 |          1461 | 375x3056 and 375x2976            | below RED   |
| /en/learn/paths         |   375 | dark  |     0.701 |       0.165 |         580 |          1512 | 375x3056 and 375x2976            | below RED   |
| /en/learn/paths         |   768 | light |     0.786 |       0.258 |         443 |          2139 | 768x2658 and 768x2220            | below RED   |
| /en/learn/paths         |   768 | dark  |     0.653 |       0.256 |         821 |          2190 | 768x2658 and 768x2220            | below RED   |
| /en/learn/paths         |  1280 | light |     0.770 |       0.165 |         500 |          2053 | 1280x2146 and 1280x1948          | below RED   |
| /en/learn/paths         |  1280 | dark  |     0.597 |       0.164 |         857 |          2107 | 1280x2146 and 1280x1948          | below RED   |
| /en/learn/paths/careers |   375 | light |     0.685 |       0.229 |         432 |          1022 | 375x2087 and 375x1921            | below RED   |
| /en/learn/paths/careers |   375 | dark  |     0.681 |       0.223 |         449 |          1058 | 375x2087 and 375x1921            | below RED   |
| /en/learn/paths/careers |   768 | light |     0.650 |       0.306 |         545 |          1404 | 768x2041 and 768x1597            | below RED   |
| /en/learn/paths/careers |   768 | dark  |     0.649 |       0.305 |         550 |          1434 | 768x2041 and 768x1597            | below RED   |
| /en/learn/paths/careers |  1280 | light |     0.495 |       0.139 |         801 |          1274 | 1280x1453 and 1280x1367          | below RED   |
| /en/learn/paths/careers |  1280 | dark  |     0.495 |       0.137 |         815 |          1303 | 1280x1453 and 1280x1367          | below RED   |

Reading: all twelve rows are below RED, and none is at the noise floor (tolerance 1), so the classes are not closed. Hub page heights differ with the old page taller at every width (375: 3056 against 2976; 768: 2658 against 2220; 1280: 2146 against 1948). Category page heights also differ with the old page taller (375: 2087 against 1921; 768: 2041 against 1597; 1280: 1453 against 1367). The residuals are recorded as P6L-04 (hub) and P6L-05 (category) in `../../evidence/P6-Harness/design-parity-exceptions.md`.
