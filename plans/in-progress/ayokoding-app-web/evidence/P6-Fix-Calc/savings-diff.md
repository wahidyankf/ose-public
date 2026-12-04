# Savings tab (P6P-08, P6P-09, P6P-10): final-run diff (P6-Fix-Calc)

Source: the final harness run on the current build, 12 cells, tolerance 1, both modes. Unmasked reports are `evidence/P6-Fix-Calc/green-savings-report.md` and `green-savings-run.raw.txt`; masked reports are `masked-savings-report.md` and `masked-savings-run.raw.txt` (`DESIGN_PARITY_MASK=accepted`). The D32 verdict in each row uses the pixel ratio of its mode against the RED ratio of the pre-fix refactor tree (`evidence/P6-Fix-Calc/closing-d32.md`).

| Locale | Width | Theme | Old height | New height | Height diff | Ratio (unmasked) | Ratio (masked) | RED ratio | D32 (unmasked) | D32 (masked) |
| ------ | ----: | ----- | ---------: | ---------: | ----------: | ---------------: | -------------: | --------: | -------------- | ------------ |
| en     |   375 | light |      10021 |      10006 |      -0.15% |         0.396755 |       0.396175 |  0.551093 | pass           | pass         |
| en     |   375 | dark  |      10021 |      10006 |      -0.15% |         0.343254 |       0.342682 |  0.422404 | pass           | pass         |
| en     |   768 | light |       2282 |       2280 |      -0.09% |         0.195241 |       0.194287 |  0.329670 | pass           | pass         |
| en     |   768 | dark  |       2282 |       2280 |      -0.09% |         0.175978 |       0.175029 |  0.311489 | pass           | pass         |
| en     |  1280 | light |       2134 |       2137 |      +0.14% |         0.176651 |       0.176000 |  0.293269 | pass           | pass         |
| en     |  1280 | dark  |       2134 |       2137 |      +0.14% |         0.165090 |       0.164445 |  0.285012 | pass           | pass         |
| id     |   375 | light |      10569 |      10554 |      -0.14% |         0.404987 |       0.404483 |  0.498471 | pass           | pass         |
| id     |   375 | dark  |      10569 |      10554 |      -0.14% |         0.350302 |       0.349802 |  0.384973 | pass           | pass         |
| id     |   768 | light |       2226 |       2224 |      -0.09% |         0.200505 |       0.199478 |  0.357263 | pass           | pass         |
| id     |   768 | dark  |       2226 |       2224 |      -0.09% |         0.183130 |       0.182105 |  0.337869 | pass           | pass         |
| id     |  1280 | light |       2134 |       2137 |      +0.14% |         0.173246 |       0.172568 |  0.290232 | pass           | pass         |
| id     |  1280 | dark  |       2134 |       2137 |      +0.14% |         0.162888 |       0.162215 |  0.282580 | pass           | pass         |

Cells meeting D32 in both modes: 12 of 12.
