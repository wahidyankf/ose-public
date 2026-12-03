# Path landing (P6L-07) after the P6-Fix-Rest layout fix

Source: `path-landing-report.md` (masked, tolerance 1, six cells, `-g "path landing"`). RED from
`P6-Gate/design-report.md`. Heights are old/new in px.

| Locale | Width | Theme |      RED |      Now | Now <= RED | Heights old/new | Height diff % | Landmarks | Headings | D32 |
| ------ | ----: | ----- | -------: | -------: | ---------- | --------------- | ------------: | --------- | -------- | --- |
| en     |   375 | light | 0.596430 | 0.234458 | yes        | 6316/6338       |          0.35 | equal     | equal    | MET |
| en     |   375 | dark  | 0.270382 | 0.231260 | yes        | 6316/6338       |          0.35 | equal     | equal    | MET |
| en     |   768 | light | 0.576572 | 0.174455 | yes        | 4861/4897       |          0.74 | equal     | equal    | MET |
| en     |   768 | dark  | 0.279849 | 0.171721 | yes        | 4861/4897       |          0.74 | equal     | equal    | MET |
| en     |  1280 | light | 0.428923 | 0.133403 | yes        | 3725/3709       |          0.43 | equal     | equal    | MET |
| en     |  1280 | dark  | 0.217933 | 0.131565 | yes        | 3725/3709       |          0.43 | equal     | equal    | MET |

Before this fix the same cells were above RED at 375 (0.721045, 0.361265) and 1280 (0.551013, 0.310120), with heights
7679 and 4696 at 375 and 1280.
