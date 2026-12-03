# Default cost tab (P6G-02): final-run diff (P6-Fix-Calc)

Source: the final harness run on the current build, 12 cells, tolerance 1, both modes. Unmasked reports are `evidence/P6-Fix-Calc/green-cost-report.md` and `green-cost-run.raw.txt`; masked reports are `masked-cost-report.md` and `masked-cost-run.raw.txt` (`DESIGN_PARITY_MASK=accepted`). The D32 verdict in each row uses the pixel ratio of its mode against the RED ratio of the pre-fix refactor tree (`evidence/P6-Fix-Calc/closing-d32.md`).

| Locale | Width | Theme | Old height | New height | Height diff | Ratio (unmasked) | Ratio (masked) | RED ratio | D32 (unmasked) | D32 (masked) |
| ------ | ----: | ----- | ---------: | ---------: | ----------: | ---------------: | -------------: | --------: | -------------- | ------------ |
| en     |   375 | light |      12460 |      12467 |      +0.06% |         0.274011 |       0.273724 |  0.525716 | pass           | pass         |
| en     |   375 | dark  |      12460 |      12467 |      +0.06% |         0.243491 |       0.243208 |  0.426514 | pass           | pass         |
| en     |   768 | light |       2206 |       2209 |      +0.14% |         0.166411 |       0.165362 |  0.371536 | pass           | pass         |
| en     |   768 | dark  |       2206 |       2209 |      +0.14% |         0.144515 |       0.143481 |  0.338949 | pass           | pass         |
| en     |  1280 | light |       2110 |       2123 |      +0.62% |         0.191429 |       0.190548 |  0.487576 | pass           | pass         |
| en     |  1280 | dark  |       2110 |       2123 |      +0.62% |         0.177993 |       0.177126 |  0.472171 | pass           | pass         |
| id     |   375 | light |      12378 |      12385 |      +0.06% |         0.279284 |       0.278966 |  0.487397 | pass           | pass         |
| id     |   375 | dark  |      12378 |      12385 |      +0.06% |         0.249624 |       0.249309 |  0.398741 | pass           | pass         |
| id     |   768 | light |       2150 |       2153 |      +0.14% |         0.174777 |       0.173656 |  0.395742 | pass           | pass         |
| id     |   768 | dark  |       2150 |       2153 |      +0.14% |         0.154780 |       0.153667 |  0.365331 | pass           | pass         |
| id     |  1280 | light |       2110 |       2123 |      +0.62% |         0.193271 |       0.192331 |  0.489032 | pass           | pass         |
| id     |  1280 | dark  |       2110 |       2123 |      +0.62% |         0.181047 |       0.180114 |  0.474070 | pass           | pass         |

Cells meeting D32 in both modes: 12 of 12.
