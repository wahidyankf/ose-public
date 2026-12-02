# P6-Fix-Shell closing design-parity run

Run on the unit head after the harness fix (`3f0b3c4fe`) and the locale-rule merge (`dfdb6ed0b`). Default old port 3101 (`DESIGN_PARITY_OLD_PORT` unset), HIPPO admission, harness lock held for the whole run. Both modes passed 197 tests.

Proof: `closing-run.raw.txt` (log), `closing-report.md` (unmasked), `closing-masked-report.md` (masked).

Bars: D32 for page rows (page height within 1% of the old page, landmark count and heading outline equal, pixel ratio not above the cell's RED). D39 for component-state rows (the component box plus an 8 px backdrop margin, ratio 0.000000 under the mask).

## Landing (P6S-07, P6P-05): page-level D32

Heights equal the old page in all twelve cells (en 2415, 1654, 1546; id 2619, 1782, 1606 px at 375, 768, 1280). Landmark count and heading outline equal in all twelve cells. The report's focus-order entries differ in count-neutral ways; focus is not a D32 criterion.

| Locale | Width | Light unmasked / masked (RED)  | Dark unmasked / masked (RED)   |
| ------ | ----- | ------------------------------ | ------------------------------ |
| en     | 375   | 0.083721 / 0.083549 (0.378905) | 0.069570 / 0.069396 (0.260613) |
| en     | 768   | 0.083817 / 0.083183 (0.231407) | 0.060465 / 0.059833 (0.166574) |
| en     | 1280  | 0.051766 / 0.051359 (0.227854) | 0.044899 / 0.044493 (0.166504) |
| id     | 375   | 0.079018 / 0.078860 (0.348234) | 0.066169 / 0.066009 (0.239851) |
| id     | 768   | 0.080546 / 0.079937 (0.248481) | 0.057525 / 0.056916 (0.182128) |
| id     | 1280  | 0.051810 / 0.051404 (0.243491) | 0.044438 / 0.044033 (0.177399) |

Every cell is below its RED. Verdict: P6S-07 and P6P-05 close under D32. The report also lists "heading h3 follows h1" as a new-page heading problem in every landing cell. It is not an old-versus-new difference, so it does not affect the D32 verdict, but it is recorded as a residual.

## Locale menu open (P6S-02): component-state D39

Crop: the `[role="menu"]` box plus 8 px. The ratios are the same in the unmasked and masked runs.

| Locale | Width          | Light (RED)                                    | Dark (RED)                |
| ------ | -------------- | ---------------------------------------------- | ------------------------- |
| en     | 375            | 0.230592 (0.390666)                            | 0.138745 (0.262259)       |
| en     | 768            | 0.268182 (0.240307) ABOVE RED                  | 0.127201 (0.167881)       |
| en     | 1280           | 0.268182 (0.233483) ABOVE RED                  | 0.127201 (0.167330)       |
| id     | 375, 768, 1280 | not compared: old crop 162x90, new crop 154x90 | not compared (same sizes) |

Structure: the old open menu exposes 0 landmarks and 0 headings. The new open menu exposes 4 to 5 landmarks and 13 to 14 headings, in all twelve cells. None of the cells reach 0.000000 under the mask. Verdict: P6S-02 stays open. Two light cells are above RED, the Indonesian crops differ in size, and no cell is at 0.000000.

## Mobile sheet open (P6S-03): component-state D39

Crop: the `#mobile-nav:not([hidden])` panel plus 8 px.

| Locale | Theme | Ratio (RED)         |
| ------ | ----- | ------------------- |
| en     | light | 0.089692 (0.307546) |
| en     | dark  | 0.079714 (0.211614) |
| id     | light | 0.112635 (0.412362) |
| id     | dark  | 0.104692 (0.289437) |

Every ratio is below its RED, and the heights match. Structure: with the sheet open, the old drawer exposes 1 landmark and 1 heading, while the new page exposes 5 landmarks and 14 (en) or 15 (id) headings. The new page keeps its own landmarks and headings exposed while the sheet is open. Verdict: P6S-03 stays open, because no cell reaches 0.000000 under the mask and the structure differs from the old drawer.

## Final-rerun box

Stays unticked. P6S-07 and P6P-05 close. P6S-02 and P6S-03 do not, so the box is not ticked.

## Residuals

- The earlier closing runs read the sheet and landing structure with hidden elements counted. That was the cause of the 5-versus-6 and 13-versus-14 counts. The exposed-only reader fixes it and is recorded above.
- The landing "focus differ" entries are not a D32 criterion and are not counted.
