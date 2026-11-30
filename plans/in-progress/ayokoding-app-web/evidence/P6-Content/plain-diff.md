# Plain content page class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `plain content page`: `/en/about-ayokoding` and `/id/belajar`, 12 rows (2 routes, 3 widths, light and dark).

Plain pages render through the lesson template: the new app has no separate plain-page template. This is recorded as
P6C-03.

## Round 6 result (final head f56050b99, `final-design-parity-head/report.md`)

Mean ratio over the 12 rows: RED 0.243, final 0.054.

| Route               | Width | RED light | Final light | RED dark | Final dark | Final regions (light) | Heights (old and new, final) |
| ------------------- | ----: | --------: | ----------: | -------: | ---------: | --------------------: | ---------------------------- |
| /en/about-ayokoding |   375 |     0.230 |       0.058 |    0.227 |      0.055 |                   327 | 375x4132 and 375x3979        |
| /en/about-ayokoding |   768 |     0.279 |       0.050 |    0.277 |      0.049 |                   381 | 768x3196 and 768x3087        |
| /en/about-ayokoding |  1280 |     0.168 |       0.056 |    0.167 |      0.056 |                   361 | 1280x2516 and 1280x2407      |
| /id/belajar         |   375 |     0.158 |       0.118 |    0.150 |      0.103 |                   303 | 375x835 and 375x823          |
| /id/belajar         |   768 |     0.353 |       0.032 |    0.351 |      0.029 |                   166 | same                         |
| /id/belajar         |  1280 |     0.275 |       0.021 |    0.275 |      0.020 |                   170 | same                         |

## Reading

- Every plain row is below its RED value in both themes. `/en/about-ayokoding` is below RED at all three widths
  (P6C-06, closed).
- `/id/belajar` at 375 is now below RED: 0.118 light and 0.103 dark, against RED 0.158 and 0.150. Its height is 823
  against the old 835, down from 967 in head3. That closes P6C-07 under the same rule used for the other content rows.
  Head3 attributed the earlier 375 gap to a 132px height difference (old 835, new 967). The new height is now 823. Round 6 did not measure which change moved it, so the cause is not pinned here.
- Structure still differs in every row (P6C-03).

## Limits

- Whole-page capture, so the plain-page body and chrome are not separated from the sidebar and breadcrumb changes.
- The rows are at or below RED, not at the noise floor (tolerance 1). The 375 belajar and 375 about rows are still
  between 0.05 and 0.12.

## Earlier results

Head3 (committed head 643a53bac, `head3-report.md`): mean 0.083. Its `/id/belajar` 375 light value was 0.234, above
RED 0.158. That is the value P6C-07 recorded before round 6.

## Residual rows

P6C-02 (heights), P6C-03 (structure and template) in `evidence/P6-Harness/design-parity-exceptions.md`. P6C-06 and P6C-07
are closed by measurement.
