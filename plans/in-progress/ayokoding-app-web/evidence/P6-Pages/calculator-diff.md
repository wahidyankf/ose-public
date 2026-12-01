# Calculator (P6-Pages): slice-by-slice diff

Measured by `ayokoding-web-fe-e2e:test:e2e:design-parity` at tolerance 1 (the noise floor), baseline mode. RED is
the HEAD baseline (`red-baseline-report.md`). Each GREEN ratio is compared with the RED ratio of the same cell.

The harness measures the default cost-of-living tab only. Slices 3 to 5 add the savings table, the minimum-role
table, and the city detail, which sit below the default tab and are not in any harness cell. Their ratios therefore
match slice 2. The slice-level evidence for those sections is the unit gate and the per-slice report files.

## Per-slice ratios (pixel ratio, lower is better)

| Locale | Width | Theme |      RED |  Slice 1 |  Slice 2 | Slices 3 to 5 | Filter layout | Final head |
| ------ | ----: | ----- | -------: | -------: | -------: | ------------: | ------------: | ---------: |
| en     |   375 | light | 0.958626 | 0.952755 | 0.481927 |      0.481927 |      0.525716 |   0.525716 |
| en     |   375 | dark  | 0.920144 | 0.904706 | 0.396253 |      0.396253 |      0.426514 |   0.426514 |
| en     |   768 | light | 0.679047 | 0.591599 | 0.319609 |      0.319609 |      0.371536 |   0.371536 |
| en     |   768 | dark  | 0.642000 | 0.554325 | 0.286649 |      0.286649 |      0.338949 |   0.338949 |
| en     |  1280 | light | 0.703619 | 0.643580 | 0.466568 |      0.466568 |      0.487576 |   0.487576 |
| en     |  1280 | dark  | 0.683893 | 0.619087 | 0.449862 |      0.449862 |      0.472171 |   0.472171 |
| id     |   375 | light | 0.955465 | 0.948102 | 0.515585 |      0.515585 |      0.487397 |   0.487397 |
| id     |   375 | dark  | 0.911723 | 0.893770 | 0.419406 |      0.419406 |      0.398741 |   0.398741 |
| id     |   768 | light | 0.672972 | 0.587684 | 0.346215 |      0.346215 |      0.395742 |   0.395742 |
| id     |   768 | dark  | 0.639331 | 0.550264 | 0.314017 |      0.314017 |      0.365331 |   0.365331 |
| id     |  1280 | light | 0.704638 | 0.645076 | 0.468435 |      0.468435 |      0.489032 |   0.489032 |
| id     |  1280 | dark  | 0.685366 | 0.620883 | 0.451876 |      0.451876 |      0.474070 |   0.474070 |

Every calculator cell is at or below its RED ratio in every column. The final head run is
`evidence/P6-Pages/green-final-head-report.md` (commit `9b4611b28` for the lint fix, on top of `0f65ff09f`).

## Page heights (old and new, in pixels)

| Locale | Width | Theme | Old (RED and final) | New, final head |
| ------ | ----: | ----- | ------------------- | --------------- |
| en     |   375 | both  | 375x12460           | 375x13572       |
| en     |   768 | both  | 768x2206            | 768x2683        |
| en     |  1280 | both  | 1280x2110           | 1280x3236       |
| id     |   375 | both  | 375x12378           | 375x13667       |
| id     |   768 | both  | 768x2150            | 768x2683        |
| id     |  1280 | both  | 1280x2110           | 1280x3236       |

## What each slice added

- Slice 1: the page frame (`calculator.html`) with the old page parts, headings, and copy keys.
- Slice 2 (`48c85dd6e`): the cost-of-living table with the old columns, healthcare hue and label, and the
  public-school foreigner badge. This is the step that moved the ratios from about 0.95 to about 0.48 at 375.
- Slice 3 (`06b89addc`): the savings table with the old net and savings columns. Not in the default-tab cell.
- Slice 4 (`7f4ea8bbe`): the minimum-role results table with the old columns, divider, minimum marker, and the
  twelve-row below-bar preview. Not in the default-tab cell.
- Slice 5 (`6e0752790`): the selected city detail on the cost tab (the city card with the monthly expenses and the
  back link). Not in the default-tab cell.
- Filter layout (`6b2291f26`): the filters grouped into the geographic and household groups with the old labels. This
  is the only change after slice 2 that moved the ratios. The change ranges from -0.028 (Indonesian light at 375) to
  +0.052 (Indonesian dark at 768), and the page is taller in every cell (13572 and 13667 at 375 against 13100 and
  13195 before).
- REFACTOR (`0f65ff09f`): the table styles shared between the benchmark and the calculator. No harness change.
- C4 lint fix (`9b4611b28`): the nilaway findings in the table lookups. The lookup helpers are gone and each lookup
  is an inline scan. No harness change.

## Residual rows

The calculator residuals are the P6P rows in `evidence/P6-Harness/design-parity-exceptions.md`:

- P6P-08: the savings annual gross line and the total comp column are not ported.
- P6P-09: the percent-of-net beside each savings figure is not ported.
- P6P-10: the savings sort toggle is not ported.
- P6P-11: the minimum-role input block is not ported.
- P6P-12: the region clear button and the country-change advisory are not ported, and the city-detail back link does
  not reproduce the old app behaviour for a derived region.

The not-found id 375 cells (Indonesian light 0.082533 and dark 0.072287 against RED 0.081590 and 0.071247) are the
known P6P-03 item and sit outside this calculator class.
