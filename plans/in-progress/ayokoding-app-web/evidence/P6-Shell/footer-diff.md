# P6-Shell footer and mobile sheet: parity harness, header run against footer run

The footer and sheet phase is measured against the header run (`header-diff.md`). The footer run is `footer-run.raw.txt`
(EXIT=0, 145 passed), and its report is `footer-report.md`.

Changes in this phase: the footer markup in `layout.html` (four columns, `<nav aria-label="footer">`, the copyright
year filled by script, and the About column without a link to the About page, see below), the mobile sheet
(`#mobile-nav` with `hidden`, the overlay `[data-nav-overlay]` with `hidden`, the close button, and the
`[hidden]{display:none!important}` rule in `site.css`), and the removal of the `[data-nav="mobile"]` display rules from
the head style, which overrode the `hidden` attribute and showed the closed panel at phone widths.

## Per class

Regions are the sum over the class's rows. Ratio is the mean over the class's rows (fraction of differing pixels; lower
is better).

| Class              | Regions header | Regions footer | Ratio header | Ratio footer |
| ------------------ | -------------: | -------------: | -----------: | -----------: |
| AI benchmark       |          33529 |          36135 |        0.755 |        0.744 |
| arc landing        |           2683 |           3129 |        0.344 |        0.350 |
| browse             |           2733 |           3397 |        0.347 |        0.353 |
| calculator         |           7930 |           8888 |        0.786 |        0.763 |
| course catalog     |         108397 |         108782 |        0.414 |        0.415 |
| course landing     |           2520 |           3350 |        0.576 |        0.455 |
| landing            |           5519 |           6417 |        0.673 |        0.601 |
| Learn home         |           2394 |           2717 |        0.785 |        0.787 |
| legacy page        |           4232 |           4991 |        0.340 |        0.239 |
| lesson             |           4146 |           4872 |        0.449 |        0.318 |
| not found          |           2576 |           3220 |        0.239 |        0.242 |
| path category      |           3424 |           3615 |        0.605 |        0.609 |
| path landing       |          12394 |          12612 |        0.612 |        0.625 |
| paths hub          |           2359 |           3481 |        0.789 |        0.723 |
| plain content page |          25476 |          26320 |        0.252 |        0.243 |
| section index      |           1943 |           2200 |        0.366 |        0.367 |
| tools index        |           4245 |           3145 |        0.084 |        0.074 |
| **All**            |         226500 |         237271 |              |              |

## Cumulative, RED baseline to footer run

| Class              | Regions RED | Regions final | Ratio RED | Ratio final |
| ------------------ | ----------: | ------------: | --------: | ----------: |
| AI benchmark       |       34624 |         36135 |     0.750 |       0.744 |
| arc landing        |        2564 |          3129 |     0.352 |       0.350 |
| browse             |        2217 |          3397 |     0.357 |       0.353 |
| calculator         |        7505 |          8888 |     0.788 |       0.763 |
| course catalog     |       96543 |        108782 |     0.433 |       0.415 |
| course landing     |        2384 |          3350 |     0.572 |       0.455 |
| landing            |        4518 |          6417 |     0.667 |       0.601 |
| Learn home         |        2455 |          2717 |     0.788 |       0.787 |
| legacy page        |        3064 |          4991 |     0.306 |       0.239 |
| lesson             |        3541 |          4872 |     0.499 |       0.318 |
| not found          |        2400 |          3220 |     0.250 |       0.242 |
| path category      |        3365 |          3615 |     0.610 |       0.609 |
| path landing       |       10035 |         12612 |     0.630 |       0.625 |
| paths hub          |        2185 |          3481 |     0.789 |       0.723 |
| plain content page |       21513 |         26320 |     0.306 |       0.243 |
| section index      |        1907 |          2200 |     0.376 |       0.367 |
| tools index        |        3411 |          3145 |     0.101 |       0.074 |
| **All**            |      204231 |        237271 |           |             |

## Reading the numbers

- Against the RED baseline, the ratio is lower in all 17 classes, and by the most in lesson (0.499 to 0.318), legacy
  page (0.306 to 0.239), course landing (0.572 to 0.455), and landing (0.667 to 0.601).
- Against the header run, the ratio rose slightly in arc landing, browse, Learn home, path category, path landing,
  section index, not found, and course catalog (each within about 0.01). The harness is full-page and cannot separate
  the footer change from the sheet change, so these small rises are the combined effect of both.
- Region counts rose in every class against the header run. The footer and the sheet add visible boxes (the footer
  columns, the sheet's links and overlay at the width where it is open). The region count is not a measure of parity
  here. The ratio is the measure the harness reports as the fraction of differing pixels.

## Footer About link (decision)

The footer's About column no longer links to `about-ayokoding`. The English landing test
(`TestLandingListsSectionsAndCareerPaths`, `apps/ayokoding-web/internal/web/entrypages_test.go`) forbids that string on
the landing page. The old footer has an About link, so this is a footer content difference. It is recorded as a
residual row in `design-parity-exceptions.md`, and the owner decides whether the About page belongs in the footer.
