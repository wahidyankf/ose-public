# P6-Fix-Calc: P6G-02 default cost tab, what makes the page taller and the extra landmarks

This record comes before the GREEN change for P6G-02. It names the elements that make the page taller and the elements
that add landmarks, using the harness structure reader (`readStructure` in `support/design-parity.ts`) and the baseline
run (`red-baseline-run.raw.txt`, `red-calc-rows.md`).

## Landmark lists (default cost tab, English, 375 px)

The harness reader counts `header`, `nav`, `main`, `aside`, and `footer` elements and the explicit landmark roles, and
compares the lists exactly (`structureDifferences`). The measured lists are:

| Site                               | Landmark list                                                   | Count |
| ---------------------------------- | --------------------------------------------------------------- | ----- |
| Old app (3101)                     | header, nav, main, main, nav, footer, nav                       | 7     |
| New app, before the GREEN change   | header, nav, main, nav, then 31 × header, footer, nav           | 37    |
| New app, after the card-header fix | header, nav, main, nav, footer, nav (`TestCalculatorLandmarks`) | 6     |

The 31 extra `header` elements are the mobile city cards in `calculator-cost.html`: each card's `<header
class="calc-city-card-head">` is a banner-like landmark to the harness, and the card belongs to the `article`, so the
ARIA role is generic. The card header becomes a `<div>` with the same class, so the styles do not change.

The count moves from 37 to 6, not to 7. The remaining difference is one `main`. The old calculator content
(`apps/ayokoding-www/src/app/[locale]/tools/cost-of-living-calculator/calculator-content.tsx`, line 296) renders its own
`<main>` inside the layout's `<main>`. The new page has one `main`. Matching the old list exactly would mean reproducing
a second `main`, which is invalid HTML (a document may have one `main`). That is an owner decision, so P6G-02 stays open
with this cause (see the exceptions file and the final report).

## Page heights (English, 375, 768, and 1280 px)

The baseline heights are the old app's and the new app's before the GREEN change:

| Width | Old (px) | New before GREEN (px) | Old height expected by the plan |
| ----: | -------: | --------------------: | ------------------------------: |
|   375 |    12460 |                 13572 |                           12460 |
|   768 |     2206 |                  2683 |                            2206 |
|  1280 |     2110 |                  3236 |                            2110 |

The new heights for Indonesian are 13667, 2683, and 3236 at the same widths, against the old 12378, 2150, and 2110
(`red-calc-rows.md`). The block-level share of each difference is not yet measured. The post-GREEN harness rerun
(`green-cost-run.raw.txt`) gives the heights after the card-header change, and the per-block measurement is recorded with
that run.

## Conclusion for the GREEN step

- The 31 card headers are the landmarks the harness counts beyond the old page's structure. Converting them to `div`
  removes them and leaves 6 landmarks, one short of the old 7, because of the old page's second `main`.
- The height difference is not explained by the landmark change. It needs the post-GREEN measurement before any height
  fix is claimed.
