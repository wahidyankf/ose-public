# P6-Shell tokens and typography: parity harness before and after

## Runs

| Run    | Installed state                                  | Log                        | Report                   | Exit | Result     |
| ------ | ------------------------------------------------ | -------------------------- | ------------------------ | ---- | ---------- |
| RED    | original layout, original `site.css`             | `red-baseline-run.raw.txt` | `red-baseline-report.md` | 0    | 145 passed |
| Tokens | original layout, phase-1 `site.css`              | `tokens-run.raw.txt`       | `tokens-report.md`       | 0    | 145 passed |
| Header | phase-2 layout (header only), phase-2 `site.css` | `header-run.raw.txt`       | `header-report.md`       | 0    | 145 passed |

The harness mode is `baseline` with tolerance 1 (the measured noise floor). It exits 0 when every row runs and writes
the report, so an exit of 0 does not mean the rows match. The columns below are the numbers to compare.

A first tokens run was made before the Nx input fix described in `c2-gherkin.md`. The build step had reused a cached
binary without the phase-1 CSS, so its numbers equalled the RED baseline to the region. That run is not used here. It
was rerun after the fix, and only the rerun is reported.

## Method

- Regions: the sum over the class's rows of the harness region count (union boxes, full page).
- Ratio: the mean over the class's rows of the harness pixel ratio, the fraction of differing pixels. Lower is better.
  The harness defines the pixel ratio in `apps/ayokoding-web/internal/parity/pixeldiff.go`.
- Rows: 144 in each run, in 17 classes. The suite reports 145 passed tests, one more than the rows.

## Per class

| Class              | Rows | Regions RED | Regions tokens | Regions header | Ratio RED | Ratio tokens | Ratio header |
| ------------------ | ---: | ----------: | -------------: | -------------: | --------: | -----------: | -----------: |
| AI benchmark       |   12 |       34624 |          32972 |          33529 |     0.750 |        0.756 |        0.755 |
| arc landing        |    6 |        2564 |           2626 |           2683 |     0.352 |        0.351 |        0.344 |
| browse             |   12 |        2217 |           2426 |           2733 |     0.357 |        0.355 |        0.347 |
| calculator         |   12 |        7505 |           8182 |           7930 |     0.788 |        0.789 |        0.786 |
| course catalog     |    6 |       96543 |         106600 |         108397 |     0.433 |        0.413 |        0.414 |
| course landing     |    6 |        2384 |           2448 |           2520 |     0.572 |        0.576 |        0.576 |
| landing            |   12 |        4518 |           5298 |           5519 |     0.667 |        0.680 |        0.673 |
| Learn home         |    6 |        2455 |           2425 |           2394 |     0.788 |        0.788 |        0.785 |
| legacy page        |    6 |        3064 |           4226 |           4232 |     0.306 |        0.344 |        0.340 |
| lesson             |    6 |        3541 |           3837 |           4146 |     0.499 |        0.453 |        0.449 |
| not found          |   12 |        2400 |           2547 |           2576 |     0.250 |        0.250 |        0.239 |
| path category      |    6 |        3365 |           3394 |           3424 |     0.610 |        0.610 |        0.605 |
| path landing       |    6 |       10035 |          12696 |          12394 |     0.630 |        0.614 |        0.612 |
| paths hub          |    6 |        2185 |           2377 |           2359 |     0.789 |        0.791 |        0.789 |
| plain content page |   12 |       21513 |          25708 |          25476 |     0.306 |        0.256 |        0.252 |
| section index      |    6 |        1907 |           1928 |           1943 |     0.376 |        0.374 |        0.366 |
| tools index        |   12 |        3411 |           5037 |           4245 |     0.101 |        0.097 |        0.084 |
| **All**            |  144 |      204231 |         224727 |         226500 |           |              |              |

The row counts in the first column sum to 144. The "Rows" figure for "All" is the sum of the per-class counts.

## Reading the numbers

- The tokens phase lowered the ratio for the content pages (plain content 0.306 to 0.256, lesson 0.499 to 0.453,
  course catalog 0.433 to 0.413, path landing 0.630 to 0.614). It raised the ratio for the landing page (0.667 to
  0.680) and the legacy page (0.306 to 0.344).
- The tokens phase raised the region count in every class. Regions are the connected differing boxes, so a change in
  typography spreads differences over more boxes even when the differing area falls.
- The header phase lowered the ratio in 16 of the 17 classes compared with the tokens run (for example landing 0.680
  to 0.673, tools index 0.097 to 0.084, not found 0.250 to 0.239). Course catalog moved from 0.413 to 0.414, which is
  within rounding. For region counts the header phase lowered six classes (calculator 8182 to 7930, tools index 5037 to
  4245, plain content page 25708 to 25476, Learn home 2425 to 2394, path landing 12696 to 12394, paths hub 2377 to 2359) and raised the other eleven.
- The harness is full-page only. The per-region effect of the header cannot be isolated from the page, so the header
  numbers are the cumulative effect of the header on top of the tokens, and the footer and sheet phase is measured
  the same way.

## Residual

Rows with a difference remain in all 144 rows. The residual rows and their causes are in
`design-parity-exceptions.md` (P6-Shell section). Nothing here is accepted.
