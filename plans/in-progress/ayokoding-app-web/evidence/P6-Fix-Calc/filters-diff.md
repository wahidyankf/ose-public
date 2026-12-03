# Filters (P6P-12): final-run diff (P6-Fix-Calc)

Source: the final harness run on the current build, 12 cells, tolerance 1, both modes. Unmasked reports are `evidence/P6-Fix-Calc/green-filters-report.md` and `green-filters-run.raw.txt`; masked reports are `masked-filters-report.md` and `masked-filters-run.raw.txt` (`DESIGN_PARITY_MASK=accepted`). The D32 verdict in each row uses the pixel ratio of its mode against the RED ratio of the pre-fix refactor tree (`evidence/P6-Fix-Calc/closing-d32.md`).

| Locale | Width | Theme | Old height | New height | Height diff | Ratio (unmasked) | Ratio (masked) | RED ratio | D32 (unmasked) | D32 (masked) |
| ------ | ----: | ----- | ---------: | ---------: | ----------: | ---------------: | -------------: | --------: | -------------- | ------------ |
| en     |   375 | light |       1626 |       1637 |      +0.68% |         0.217771 |       0.215269 |  0.622893 | pass           | pass         |
| en     |   375 | dark  |       1626 |       1637 |      +0.68% |         0.136852 |       0.134404 |  0.508344 | pass           | pass         |
| en     |   768 | light |       1040 |       1043 |      +0.29% |         0.149414 |       0.147192 |  0.506064 | pass           | pass         |
| en     |   768 | dark  |       1040 |       1043 |      +0.29% |         0.108350 |       0.106159 |  0.454130 | pass           | pass         |
| en     |  1280 | light |        949 |        953 |      +0.42% |         0.125321 |       0.123799 |  0.429674 | pass           | pass         |
| en     |  1280 | dark  |        949 |        953 |      +0.42% |         0.098627 |       0.097125 |  0.395189 | pass           | pass         |
| id     |   375 | light |       1554 |       1565 |      +0.71% |         0.220664 |       0.217796 |  0.659028 | pass           | pass         |
| id     |   375 | dark  |       1554 |       1565 |      +0.71% |         0.140928 |       0.138089 |  0.546744 | pass           | pass         |
| id     |   768 | light |       1040 |       1043 |      +0.29% |         0.150429 |       0.148115 |  0.511960 | pass           | pass         |
| id     |   768 | dark  |       1040 |       1043 |      +0.29% |         0.110139 |       0.107842 |  0.459767 | pass           | pass         |
| id     |  1280 | light |        949 |        953 |      +0.42% |         0.125935 |       0.124330 |  0.433082 | pass           | pass         |
| id     |  1280 | dark  |        949 |        953 |      +0.42% |         0.099788 |       0.098195 |  0.398867 | pass           | pass         |

Cells meeting D32 in both modes: 12 of 12.
