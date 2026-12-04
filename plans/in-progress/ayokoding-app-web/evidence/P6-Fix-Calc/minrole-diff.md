# Minimum-role tab (P6P-11): final-run diff (P6-Fix-Calc)

Source: the final harness run on the current build, 12 cells, tolerance 1, both modes. Unmasked reports are `evidence/P6-Fix-Calc/green-minrole-report.md` and `green-minrole-run.raw.txt`; masked reports are `masked-minrole-report.md` and `masked-minrole-run.raw.txt` (`DESIGN_PARITY_MASK=accepted`). The D32 verdict in each row uses the pixel ratio of its mode against the RED ratio of the pre-fix refactor tree (`evidence/P6-Fix-Calc/closing-d32.md`).

| Locale | Width | Theme | Old height | New height | Height diff | Ratio (unmasked) | Ratio (masked) | RED ratio | D32 (unmasked) | D32 (masked) |
| ------ | ----: | ----- | ---------: | ---------: | ----------: | ---------------: | -------------: | --------: | -------------- | ------------ |
| en     |   375 | light |      55171 |      55187 |      +0.03% |         0.294594 |       0.294502 |  0.644296 | pass           | pass         |
| en     |   375 | dark  |      55171 |      55187 |      +0.03% |         0.267207 |       0.267117 |  0.543317 | pass           | pass         |
| en     |   768 | light |      20034 |      20025 |      -0.04% |         0.169614 |       0.169476 |  0.221290 | pass           | pass         |
| en     |   768 | dark  |      20034 |      20025 |      -0.04% |         0.165659 |       0.165523 |  0.216467 | pass           | pass         |
| en     |  1280 | light |      19870 |      19861 |      -0.05% |         0.172983 |       0.172899 |  0.225277 | pass           | pass         |
| en     |  1280 | dark  |      19870 |      19861 |      -0.05% |         0.170819 |       0.170736 |  0.222697 | pass           | pass         |
| id     |   375 | light |      55135 |      55153 |      +0.03% |         0.304122 |       0.304012 |  0.666947 | pass           | pass         |
| id     |   375 | dark  |      55135 |      55153 |      +0.03% |         0.276623 |       0.276515 |  0.562148 | pass           | pass         |
| id     |   768 | light |      19978 |      19969 |      -0.05% |         0.170717 |       0.170568 |  0.223852 | pass           | pass         |
| id     |   768 | dark  |      19978 |      19969 |      -0.05% |         0.167491 |       0.167343 |  0.220183 | pass           | pass         |
| id     |  1280 | light |      19890 |      19861 |      -0.15% |         0.173009 |       0.172895 |  0.220607 | pass           | pass         |
| id     |  1280 | dark  |      19890 |      19861 |      -0.15% |         0.171029 |       0.170915 |  0.218138 | pass           | pass         |

Cells meeting D32 in both modes: 12 of 12.
