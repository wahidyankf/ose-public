# P6-Fix-Calc: trace of the filters 1280 residual

Route: `/en/tools/cost-of-living-calculator?region=asean&country=sg`, 1280 px, light theme, English. Old app on port 3101
(`next dev`), new app on port 3191 (built binary). Both captured the way the harness captures: fresh context, theme set
in local storage, network idle, fonts ready, motion off.

Raw data (no home paths): `filters-stack-red-1280-light.raw.json` and `filters-stack-green-1280-light.raw.json` (every
block-level box in the main column, with margins and padding), and `filters-styles-red-1280-light.raw.json` and
`filters-styles-green-1280-light.raw.json` (the filter row's boxes and computed styles, for both sites).

## Residual

The RED state is the head before this fix (`31be06ee9` plus the unchanged worktree), measured by the calculator harness at
tolerance 1, unmasked: `red-head-run.raw.txt` and `red-head-report.md`. At 1280 light the page height is 949 px on the old
site and 957 px on the new site, +8 px (+0.84 percent).

## Where the 8 px come from

The filter row is the same height on both sites: its group is 44 px tall at y 285, and no filter box changes the row.
Walking the block stack below the row (`filters-stack-red-1280-light.raw.json`) puts the difference in the cost table,
which sits under the household row and the savings and minimum-role segment rows:

| Part                  | Old site                                                                    | New site, before the fix                                       |
| --------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Table block (`table`) | y 529, 110.2 px                                                             | y 529 (wrapper), 116 px                                        |
| Caption               | below the rows: 16 px margin, 16 px text (`caption-bottom`, `mt-4 text-xs`) | above the rows: 8 px padding, 20 px line, 8 px padding = 36 px |
| Header row (`thead`)  | 40 px                                                                       | 40.5 px                                                        |
| Body row (`tbody`)    | 38.2 px                                                                     | 39 px                                                          |

The caption is the cause: the new `.calc-table` leaves the caption at the top, with padding and a 1.25rem line box inherited
from `.calc-table`. The old page puts it below the rows with a 1rem margin and a 1rem line (32 px under the rows).

## Fix (test-first)

- RED: `red-head-report.md`, the harness row before the fix, 949 against 957 px at 1280 (+0.84 percent). The harness
  diff is the RED proof for a presentation change, as P6-Shell and P6-Content used.
- GREEN: `apps/ayokoding-web/internal/web/assets/css/site.css`, `.calc-table` gets `caption-side: bottom`, and
  `.calc-table caption` gets `margin-top: 1rem; padding: 0; line-height: 1rem`. No markup change.
- After the fix: the table block is 112 px, and the page is 953 px against 949 px (+4 px, +0.42 percent) at 1280 light.

The same caption rule also moves the 768 and 375 table blocks and the default cost tab, which uses the same table. Those
heights are in `final-report.md` and `closing-d32.md`.

## Not fixed (pixel only, not height)

The filter controls still differ in computed style from the old controls. These do not change any height and are not
isolated per block, so no cause is claimed for their pixel share:

- The select: old `font-weight 400`, `line-height 20px`, padding `4px 32px 4px 12px`, `display inline-block`; new
  `font-weight 500`, `line-height normal`, padding `6px 8px`, `display block`.
- The clear button: old `12px` text, no border, 16 px tall; new the browser button style, 30 px tall (it does not change the
  row height because the row aligns to the flex end).
- The advisory `output`: inline in the new flex row; the old one is a block line. It only shows after a country change
  moves the region, so the default `?region=asean&country=sg` capture does not show it.
