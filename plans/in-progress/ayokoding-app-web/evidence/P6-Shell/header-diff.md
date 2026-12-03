# P6-Shell header: parity harness, tokens run against header run

The header phase is measured against the tokens run (`tokens-diff.md`), with the tokens in place. The header run is
`header-run.raw.txt` (EXIT=0, 145 passed) and its report is `header-report.md`. The harness is full-page, so this is the
effect of the header on the whole page, not on the header box alone.

Changes in this phase: the header markup in `layout.html` (menu opener, brand, primary nav, search button and icon-only
label below 40rem, theme toggle with sun and moon icons, locale control unchanged) and the header rules in `site.css`,
scoped under `[data-shell="header"]`.

## Per class

Regions are the sum over the class's rows. Ratio is the mean over the class's rows (fraction of differing pixels; lower
is better).

| Class              | Regions tokens | Regions header | Ratio tokens | Ratio header |
| ------------------ | -------------: | -------------: | -----------: | -----------: |
| AI benchmark       |          32972 |          33529 |        0.756 |        0.755 |
| arc landing        |           2626 |           2683 |        0.351 |        0.344 |
| browse             |           2426 |           2733 |        0.355 |        0.347 |
| calculator         |           8182 |           7930 |        0.789 |        0.786 |
| course catalog     |         106600 |         108397 |        0.413 |        0.414 |
| course landing     |           2448 |           2520 |        0.576 |        0.576 |
| landing            |           5298 |           5519 |        0.680 |        0.673 |
| Learn home         |           2425 |           2394 |        0.788 |        0.785 |
| legacy page        |           4226 |           4232 |        0.344 |        0.340 |
| lesson             |           3837 |           4146 |        0.453 |        0.449 |
| not found          |           2547 |           2576 |        0.250 |        0.239 |
| path category      |           3394 |           3424 |        0.610 |        0.605 |
| path landing       |          12696 |          12394 |        0.614 |        0.612 |
| paths hub          |           2377 |           2359 |        0.791 |        0.789 |
| plain content page |          25708 |          25476 |        0.256 |        0.252 |
| section index      |           1928 |           1943 |        0.374 |        0.366 |
| tools index        |           5037 |           4245 |        0.097 |        0.084 |
| **All**            |         224727 |         226500 |              |              |

## Reading the numbers

- The ratio fell in 16 of 17 classes. Course catalog moved from 0.413 to 0.414, within rounding.
- Region counts fell in six classes and rose in eleven. The region count is not a good measure of the header alone,
  because the harness reports connected differing boxes over the full page.
- The header is a small part of each page. Most of the remaining difference is in the page body and in the sidebar and
  lesson layout, which are residual (see `design-parity-exceptions.md`).
