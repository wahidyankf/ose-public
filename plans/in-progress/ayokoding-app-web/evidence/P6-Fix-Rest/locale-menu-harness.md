# P6S-02 locale menu open: harness rerun (P6-Fix-Rest)

Command: `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1 DESIGN_PARITY_MASK=accepted` with `-g 'locale menu open'`, on the unit head 55d941e66 (after the dark-theme, coverage, 500 page, and fixture commits; dist rebuilt before the run) (raw run: `locale-menu-run.raw.txt`, EXIT=0, 12 passed).

Bar: D39, component crop, ratio 0.000000 under the mask.

| Locale | Route | Width | Theme | Old status | New status |    Ratio | Regions |
| ------ | ----- | ----: | ----- | ---------: | ---------: | -------: | ------: |
| en     | /en   |   375 | light |        200 |        200 | 0.000000 |       0 |
| en     | /en   |   375 | dark  |        200 |        200 | 0.000000 |       0 |
| en     | /en   |   768 | light |        200 |        200 | 0.000000 |       0 |
| en     | /en   |   768 | dark  |        200 |        200 | 0.000000 |       0 |
| en     | /en   |  1280 | light |        200 |        200 | 0.000000 |       0 |
| en     | /en   |  1280 | dark  |        200 |        200 | 0.000000 |       0 |
| id     | /id   |   375 | light |        200 |        200 | 0.000000 |       0 |
| id     | /id   |   375 | dark  |        200 |        200 | 0.000000 |       0 |
| id     | /id   |   768 | light |        200 |        200 | 0.000000 |       0 |
| id     | /id   |   768 | dark  |        200 |        200 | 0.000000 |       0 |
| id     | /id   |  1280 | light |        200 |        200 | 0.000000 |       0 |
| id     | /id   |  1280 | dark  |        200 |        200 | 0.000000 |       0 |

Mask report: every locale-menu row has 0 accepted-mask regions over its crop (the mask does not reach the state crop); copy in `locale-menu-mask-report.md`.

Result: all 12 cells at 0.000000. P6S-02 closes on these numbers.
