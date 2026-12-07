# Design parity: arc landing and path landing (P6-Learn)

Measured by `ayokoding-web-fe-e2e:test:e2e:design-parity` at tolerance 1, baseline mode, English route samples.
The full GREEN report is `evidence/P6-Learn/green-landing-report.md`. RED is the HEAD baseline before the P6-Learn changes.

| Route                                                          | Width | Theme | RED ratio | GREEN ratio | RED regions | GREEN regions | GREEN page heights (old and new) | Against RED |
| -------------------------------------------------------------- | ----: | ----- | --------: | ----------: | ----------: | ------------: | -------------------------------- | ----------- |
| /en/learn/paths/careers/fundamentally-strong                   |   375 | light |     0.395 |       0.148 |         432 |           429 | 375x1113 and 375x1081            | below RED   |
| /en/learn/paths/careers/fundamentally-strong                   |   375 | dark  |     0.388 |       0.137 |         443 |           449 | 375x1113 and 375x1081            | below RED   |
| /en/learn/paths/careers/fundamentally-strong                   |   768 | light |     0.372 |       0.291 |         542 |           738 | 768x1147 and 768x924             | below RED   |
| /en/learn/paths/careers/fundamentally-strong                   |   768 | dark  |     0.371 |       0.288 |         548 |           750 | 768x1147 and 768x924             | below RED   |
| /en/learn/paths/careers/fundamentally-strong                   |  1280 | light |     0.288 |       0.300 |         579 |           649 | 1280x1055 and 1280x800           | above RED   |
| /en/learn/paths/careers/fundamentally-strong                   |  1280 | dark  |     0.288 |       0.299 |         586 |           666 | 1280x1055 and 1280x800           | above RED   |
| /en/learn/paths/careers/fundamentally-strong/software-engineer |   375 | light |     0.870 |       0.691 |         107 |           694 | 375x6316 and 375x4432            | below RED   |
| /en/learn/paths/careers/fundamentally-strong/software-engineer |   375 | dark  |     0.277 |       0.468 |        3039 |          1618 | 375x6316 and 375x4432            | above RED   |
| /en/learn/paths/careers/fundamentally-strong/software-engineer |   768 | light |     0.909 |       0.706 |         128 |          1094 | 768x4861 and 768x3095            | below RED   |
| /en/learn/paths/careers/fundamentally-strong/software-engineer |   768 | dark  |     0.318 |       0.482 |        4772 |          2434 | 768x4861 and 768x3095            | above RED   |
| /en/learn/paths/careers/fundamentally-strong/software-engineer |  1280 | light |     0.933 |       0.483 |         115 |          1509 | 1280x3725 and 1280x3003          | below RED   |
| /en/learn/paths/careers/fundamentally-strong/software-engineer |  1280 | dark  |     0.448 |       0.299 |        4451 |          2702 | 1280x3725 and 1280x3003          | below RED   |

Reading: the arc landing is below RED in ten of twelve rows; the two light and dark 1280 rows are slightly above RED (0.300 against 0.288). The path landing is below RED in four rows (light at every width, dark at 1280) and above RED in the dark rows at 375 and 768 (0.468 against 0.277; 0.482 against 0.318). No row is at the noise floor. Page heights differ at every width for both pages. The residuals are recorded as P6L-06 (arc) and P6L-07 (path) in `../../evidence/P6-Harness/design-parity-exceptions.md`.
