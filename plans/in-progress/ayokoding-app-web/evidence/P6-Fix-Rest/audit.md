# P6-Fix-Rest audit (numbers only)

Bar: D32 for page-level rows (height within 1 percent of the old page at each width; landmark count and heading
outline equal; masked pixel ratio not above the cell's RED). D39 for component-state rows (masked ratio 0.000000).

Sources: `audit-masked/report.md` and `audit-unmasked/report.md` (harness at HEAD `5c284b0b8`, tolerance 1, 197 passed
each), RED from `P6-Gate/design-report.md`; state RED from `P6-Fix-Shell/red-states-report.md` (full page, for
information only, since D39 uses 0.000000); the Calc tab RED from `P6-Fix-Calc/red-baseline-report.md`.
Heights are old/new in px. A landmark or heading column shows `equal` or old/new counts.

## Page-level classes (masked)

| Class                       | Cells | D32 met | Open |
| --------------------------- | ----: | ------: | ---: |
| landing                     |    12 |      12 |    0 |
| browse                      |    12 |       0 |   12 |
| tools index                 |    12 |      12 |    0 |
| AI benchmark                |    12 |       0 |   12 |
| calculator                  |    12 |      12 |    0 |
| calculator savings tab      |    12 |      12 |    0 |
| calculator minimum-role tab |    12 |      12 |    0 |
| calculator filters          |    12 |      12 |    0 |
| Learn home                  |     6 |       0 |    6 |
| course catalog              |     6 |       0 |    6 |
| course landing              |     6 |       2 |    4 |
| paths hub                   |     6 |       0 |    6 |
| path category               |     6 |       0 |    6 |
| arc landing                 |     6 |       4 |    2 |
| path landing                |     6 |       0 |    6 |
| section index               |     6 |       2 |    4 |
| lesson                      |     6 |       2 |    4 |
| legacy page                 |     6 |       6 |    0 |
| plain content page          |    12 |      12 |    0 |
| not found                   |    12 |       0 |   12 |

## Open page-level cells (masked, D32)

| Class          | Loc |    W | Theme |      RED | Masked now | Now<=RED | Old h | New h |  Dh % | Dh<=1 | Landmarks old/new | Headings old/new | Outline equal |
| -------------- | --- | ---: | ----- | -------: | ---------: | -------- | ----: | ----: | ----: | ----- | ----------------- | ---------------- | ------------- |
| browse         | en  |  375 | light | 0.145010 |   0.128844 | yes      |   919 |   903 |  1.74 | NO    | equal             | 7/5              | NO            |
| browse         | en  |  375 | dark  | 0.098414 |   0.083343 | yes      |   919 |   903 |  1.74 | NO    | equal             | 7/5              | NO            |
| browse         | en  |  768 | light | 0.031114 |   0.029439 | yes      |  same |  same |  0.00 | yes   | equal             | 7/5              | NO            |
| browse         | en  |  768 | dark  | 0.022861 |   0.021452 | yes      |  same |  same |  0.00 | yes   | equal             | 7/5              | NO            |
| browse         | en  | 1280 | light | 0.022070 |   0.021249 | yes      |  same |  same |  0.00 | yes   | equal             | 7/5              | NO            |
| browse         | en  | 1280 | dark  | 0.016057 |   0.015335 | yes      |  same |  same |  0.00 | yes   | equal             | 7/5              | NO            |
| browse         | id  |  375 | light | 0.189567 |   0.179461 | yes      |  1027 |  1003 |  2.34 | NO    | equal             | 8/5              | NO            |
| browse         | id  |  375 | dark  | 0.114189 |   0.104221 | yes      |  1027 |  1003 |  2.34 | NO    | equal             | 8/5              | NO            |
| browse         | id  |  768 | light | 0.043712 |   0.042299 | yes      |  same |  same |  0.00 | yes   | equal             | 8/5              | NO            |
| browse         | id  |  768 | dark  | 0.028763 |   0.027541 | yes      |  same |  same |  0.00 | yes   | equal             | 8/5              | NO            |
| browse         | id  | 1280 | light | 0.028352 |   0.027449 | yes      |  same |  same |  0.00 | yes   | equal             | 8/5              | NO            |
| browse         | id  | 1280 | dark  | 0.019739 |   0.018870 | yes      |  same |  same |  0.00 | yes   | equal             | 8/5              | NO            |
| AI benchmark   | en  |  375 | light | 0.376185 |   0.375788 | yes      | 17463 | 14506 | 16.93 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | en  |  375 | dark  | 0.331676 |   0.331285 | yes      | 17463 | 14506 | 16.93 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | en  |  768 | light | 0.296089 |   0.295913 | yes      | 15819 | 13991 | 11.56 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | en  |  768 | dark  | 0.255857 |   0.255702 | yes      | 15819 | 13991 | 11.56 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | en  | 1280 | light | 0.252299 |   0.252194 | yes      | 15447 | 13734 | 11.09 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | en  | 1280 | dark  | 0.224453 |   0.224356 | yes      | 15447 | 13734 | 11.09 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | id  |  375 | light | 0.386834 |   0.386402 | yes      | 17907 | 14580 | 18.58 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | id  |  375 | dark  | 0.345121 |   0.344696 | yes      | 17907 | 14580 | 18.58 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | id  |  768 | light | 0.306010 |   0.305846 | yes      | 15999 | 13994 | 12.53 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | id  |  768 | dark  | 0.266512 |   0.266363 | yes      | 15999 | 13994 | 12.53 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | id  | 1280 | light | 0.261230 |   0.261137 | yes      | 15607 | 13734 | 12.00 | NO    | equal             | 19/18            | NO            |
| AI benchmark   | id  | 1280 | dark  | 0.233938 |   0.233847 | yes      | 15607 | 13734 | 12.00 | NO    | equal             | 19/18            | NO            |
| Learn home     | en  |  375 | light | 0.215006 |   0.212837 | yes      |  3657 |  3309 |  9.52 | NO    | equal             | equal            | yes           |
| Learn home     | en  |  375 | dark  | 0.211025 |   0.208889 | yes      |  3657 |  3309 |  9.52 | NO    | equal             | equal            | yes           |
| Learn home     | en  |  768 | light | 0.335200 |   0.334215 | yes      |  3111 |  2411 | 22.50 | NO    | 7/5               | equal            | yes           |
| Learn home     | en  |  768 | dark  | 0.333662 |   0.332784 | yes      |  3111 |  2411 | 22.50 | NO    | 7/5               | equal            | yes           |
| Learn home     | en  | 1280 | light | 0.166719 |   0.166093 | yes      |  2327 |  2139 |  8.08 | NO    | 7/5               | equal            | yes           |
| Learn home     | en  | 1280 | dark  | 0.165628 |   0.165052 | yes      |  2327 |  2139 |  8.08 | NO    | 7/5               | equal            | yes           |
| course catalog | en  |  375 | light | 0.291631 |   0.291441 | yes      | 32817 | 33011 |  0.59 | yes   | equal             | 201/19           | NO            |
| course catalog | en  |  375 | dark  | 0.169473 |   0.169286 | yes      | 32817 | 33011 |  0.59 | yes   | equal             | 201/19           | NO            |
| course catalog | en  |  768 | light | 0.256477 |   0.256013 | yes      | 23196 | 23377 |  0.78 | yes   | equal             | 201/19           | NO            |
| course catalog | en  |  768 | dark  | 0.151035 |   0.150825 | yes      | 23196 | 23377 |  0.78 | yes   | equal             | 201/19           | NO            |
| course catalog | en  | 1280 | light | 0.110900 |   0.110770 | yes      | 14150 | 14215 |  0.46 | yes   | equal             | 201/19           | NO            |
| course catalog | en  | 1280 | dark  | 0.063831 |   0.063710 | yes      | 14150 | 14215 |  0.46 | yes   | equal             | 201/19           | NO            |
| course landing | en  |  375 | light | 0.397246 |   0.388021 | yes      |  1315 |  1701 | 29.35 | NO    | equal             | equal            | yes           |
| course landing | en  |  375 | dark  | 0.309205 |   0.304895 | yes      |  1315 |  1701 | 29.35 | NO    | equal             | equal            | yes           |
| course landing | en  | 1280 | light | 0.206449 |   0.201354 | yes      |  1498 |  1375 |  8.21 | NO    | equal             | equal            | yes           |
| course landing | en  | 1280 | dark  | 0.140556 |   0.139410 | yes      |  1498 |  1375 |  8.21 | NO    | equal             | equal            | yes           |
| paths hub      | en  |  375 | light | 0.162302 |   0.159675 | yes      |  3056 |  3000 |  1.83 | NO    | 4/5               | equal            | yes           |
| paths hub      | en  |  375 | dark  | 0.157873 |   0.155296 | yes      |  3056 |  3000 |  1.83 | NO    | 4/5               | equal            | yes           |
| paths hub      | en  |  768 | light | 0.249755 |   0.248374 | yes      |  2658 |  2244 | 15.58 | NO    | 7/6               | equal            | yes           |
| paths hub      | en  |  768 | dark  | 0.247645 |   0.246388 | yes      |  2658 |  2244 | 15.58 | NO    | 7/6               | equal            | yes           |
| paths hub      | en  | 1280 | light | 0.154151 |   0.153407 | yes      |  2146 |  1972 |  8.11 | NO    | 7/6               | equal            | yes           |
| paths hub      | en  | 1280 | dark  | 0.152974 |   0.152287 | yes      |  2146 |  1972 |  8.11 | NO    | 7/6               | equal            | yes           |
| path category  | en  |  375 | light | 0.218433 |   0.214373 | yes      |  2087 |  1945 |  6.80 | NO    | equal             | 8/9              | NO            |
| path category  | en  |  375 | dark  | 0.212194 |   0.208201 | yes      |  2087 |  1945 |  6.80 | NO    | equal             | 8/9              | NO            |
| path category  | en  |  768 | light | 0.295129 |   0.293809 | yes      |  2041 |  1621 | 20.58 | NO    | 8/6               | 8/9              | NO            |
| path category  | en  |  768 | dark  | 0.293264 |   0.292103 | yes      |  2041 |  1621 | 20.58 | NO    | 8/6               | 8/9              | NO            |
| path category  | en  | 1280 | light | 0.123142 |   0.121872 | yes      |  1453 |  1391 |  4.27 | NO    | 8/6               | 8/9              | NO            |
| path category  | en  | 1280 | dark  | 0.121660 |   0.120479 | yes      |  1453 |  1391 |  4.27 | NO    | 8/6               | 8/9              | NO            |
| arc landing    | en  |  375 | light | 0.148298 |   0.139558 | yes      |  1113 |  1081 |  2.88 | NO    | equal             | equal            | yes           |
| arc landing    | en  |  375 | dark  | 0.137172 |   0.128565 | yes      |  1113 |  1081 |  2.88 | NO    | equal             | equal            | yes           |
| path landing   | en  |  375 | light | 0.596430 |   0.721045 | NO       |  6316 |  7679 | 21.58 | NO    | equal             | equal            | yes           |
| path landing   | en  |  375 | dark  | 0.270382 |   0.361265 | NO       |  6316 |  7679 | 21.58 | NO    | equal             | equal            | yes           |
| path landing   | en  |  768 | light | 0.576572 |   0.557399 | yes      |  4861 |  4841 |  0.41 | yes   | 8/6               | equal            | yes           |
| path landing   | en  |  768 | dark  | 0.279849 |   0.176302 | yes      |  4861 |  4841 |  0.41 | yes   | 8/6               | equal            | yes           |
| path landing   | en  | 1280 | light | 0.428923 |   0.551013 | NO       |  3725 |  4696 | 26.07 | NO    | 8/6               | equal            | yes           |
| path landing   | en  | 1280 | dark  | 0.217933 |   0.310120 | NO       |  3725 |  4696 | 26.07 | NO    | 8/6               | equal            | yes           |
| section index  | en  |  768 | light | 0.295560 |   0.294360 | yes      |  1530 |  1147 | 25.03 | NO    | equal             | equal            | yes           |
| section index  | en  |  768 | dark  | 0.293845 |   0.292844 | yes      |  1530 |  1147 | 25.03 | NO    | equal             | equal            | yes           |
| section index  | en  | 1280 | light | 0.337719 |   0.337185 | yes      |  1530 |  1055 | 31.05 | NO    | equal             | equal            | yes           |
| section index  | en  | 1280 | dark  | 0.337103 |   0.336638 | yes      |  1530 |  1055 | 31.05 | NO    | equal             | equal            | yes           |
| lesson         | en  |  768 | light | 0.294982 |   0.293782 | yes      |  1530 |  1160 | 24.18 | NO    | equal             | equal            | yes           |
| lesson         | en  |  768 | dark  | 0.293444 |   0.292442 | yes      |  1530 |  1160 | 24.18 | NO    | equal             | equal            | yes           |
| lesson         | en  | 1280 | light | 0.342999 |   0.342465 | yes      |  1530 |  1055 | 31.05 | NO    | equal             | equal            | yes           |
| lesson         | en  | 1280 | dark  | 0.342527 |   0.342062 | yes      |  1530 |  1055 | 31.05 | NO    | equal             | equal            | yes           |
| not found      | en  |  375 | light | 0.063100 |   0.057460 | yes      |  same |  same |  0.00 | yes   | 4/5               | 5/5              | NO            |
| not found      | en  |  375 | dark  | 0.053063 |   0.047503 | yes      |  same |  same |  0.00 | yes   | 4/5               | 5/5              | NO            |
| not found      | en  |  768 | light | 0.043430 |   0.041829 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |
| not found      | en  |  768 | dark  | 0.039433 |   0.038096 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |
| not found      | en  | 1280 | light | 0.028506 |   0.027733 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |
| not found      | en  | 1280 | dark  | 0.026498 |   0.025823 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |
| not found      | id  |  375 | light | 0.082533 |   0.041010 | yes      |  same |  same |  0.00 | yes   | 4/5               | 5/5              | NO            |
| not found      | id  |  375 | dark  | 0.072287 |   0.030940 | yes      |  same |  same |  0.00 | yes   | 4/5               | 5/5              | NO            |
| not found      | id  |  768 | light | 0.037354 |   0.023200 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |
| not found      | id  |  768 | dark  | 0.032898 |   0.018990 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |
| not found      | id  | 1280 | light | 0.024761 |   0.015547 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |
| not found      | id  | 1280 | dark  | 0.022504 |   0.013359 | yes      |  same |  same |  0.00 | yes   | 7/8               | 5/5              | NO            |

## Component-state rows (masked, D39: the bar is 0.000000)

| Class             | Loc |    W | Theme | Masked ratio | Unmasked ratio | Is 0.000000 |
| ----------------- | --- | ---: | ----- | -----------: | -------------: | ----------- |
| locale menu open  | en  |  375 | light |     0.038528 |       0.038528 | NO          |
| locale menu open  | en  |  375 | dark  |     0.033694 |       0.033694 | NO          |
| locale menu open  | en  |  768 | light |     0.047835 |       0.047835 | NO          |
| locale menu open  | en  |  768 | dark  |     0.044661 |       0.044661 | NO          |
| locale menu open  | en  | 1280 | light |     0.047835 |       0.047835 | NO          |
| locale menu open  | en  | 1280 | dark  |     0.044661 |       0.044661 | NO          |
| locale menu open  | id  |  375 | light |     0.073182 |       0.073182 | NO          |
| locale menu open  | id  |  375 | dark  |     0.068450 |       0.068450 | NO          |
| locale menu open  | id  |  768 | light |     0.087380 |       0.087380 | NO          |
| locale menu open  | id  |  768 | dark  |     0.087449 |       0.087449 | NO          |
| locale menu open  | id  | 1280 | light |     0.058436 |       0.058436 | NO          |
| locale menu open  | id  | 1280 | dark  |     0.058368 |       0.058368 | NO          |
| mobile sheet open | en  |  375 | light |     0.089692 |       0.089692 | NO          |
| mobile sheet open | en  |  375 | dark  |     0.079714 |       0.079714 | NO          |
| mobile sheet open | id  |  375 | light |     0.101267 |       0.101267 | NO          |
| mobile sheet open | id  |  375 | dark  |     0.104692 |       0.104692 | NO          |
