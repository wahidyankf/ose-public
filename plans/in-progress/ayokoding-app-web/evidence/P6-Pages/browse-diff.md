# Browse (P6-Pages)

Measured by `ayokoding-web-fe-e2e:test:e2e:design-parity` at tolerance 1 (the noise floor), baseline mode. RED is
the HEAD baseline (`red-baseline-report.md`). Each GREEN ratio is compared with the RED ratio of the same cell.

| Class  | Locale | Route      | Width | Theme | RED ratio | GREEN ratio | Against RED     | GREEN page heights (old and new) |
| ------ | ------ | ---------- | ----: | ----- | --------: | ----------: | --------------- | -------------------------------- |
| browse | en     | /en/browse |   375 | light |  0.418025 |    0.145010 | at or below RED | 375x919 and 375x903              |
| browse | en     | /en/browse |   375 | dark  |  0.221493 |    0.098414 | at or below RED | 375x919 and 375x903              |
| browse | en     | /en/browse |   768 | light |  0.394127 |    0.031114 | at or below RED | same height                      |
| browse | en     | /en/browse |   768 | dark  |  0.343033 |    0.022861 | at or below RED | same height                      |
| browse | en     | /en/browse |  1280 | light |  0.315676 |    0.022070 | at or below RED | same height                      |
| browse | en     | /en/browse |  1280 | dark  |  0.270039 |    0.016057 | at or below RED | same height                      |
| browse | id     | /id/browse |   375 | light |  0.572650 |    0.189567 | at or below RED | 375x1027 and 375x1003            |
| browse | id     | /id/browse |   375 | dark  |  0.316630 |    0.114189 | at or below RED | 375x1027 and 375x1003            |
| browse | id     | /id/browse |   768 | light |  0.425243 |    0.043712 | at or below RED | same height                      |
| browse | id     | /id/browse |   768 | dark  |  0.349775 |    0.028763 | at or below RED | same height                      |
| browse | id     | /id/browse |  1280 | light |  0.343035 |    0.028352 | at or below RED | same height                      |
| browse | id     | /id/browse |  1280 | dark  |  0.274895 |    0.019739 | at or below RED | same height                      |
