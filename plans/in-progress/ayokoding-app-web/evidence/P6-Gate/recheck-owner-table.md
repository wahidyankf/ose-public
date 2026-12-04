# Phase 6 Gate re-check: owner table

Re-check of the 21 fix rows after the four fix units merged in three staged pull requests (#820, #822, #823; D47).
Compiled on 2026-12-04 from the rerun below and from the exceptions file
(`../P6-Harness/design-parity-exceptions.md`); the owner's own decisions are quoted from
[`owner-decision.md`](./owner-decision.md) and D46 in
[005](../../tech-docs/005-decisions-and-file-impact.md#decision-record).

## Run

- Code: `main` at `41c7c2c84` (the merge of #823). Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity` under
  HIPPO, baseline mode, tolerance 1, Node 24, the old app on port 3101 and the new binary on port 3191.
- Unmasked: 233 passed (`recheck-run.raw.txt`, `recheck-report.md`). Masked with `DESIGN_PARITY_MASK=accepted`: 233
  passed (`recheck-masked-run.raw.txt`, `recheck-masked-report.md`).
- `error` mode (P6P-04, D28): 13 passed in each mode (`recheck-error-run.raw.txt`, `recheck-error-report.md`,
  `recheck-error-masked-run.raw.txt`, `recheck-error-masked-report.md`).
- Closing bar (2026-12-02): a page-level row closes when, for every cell, the page height is within 1 percent of the old
  page at 375, 768, and 1280, the landmark count and the heading outline equal the old page's, and the pixel ratio is
  recorded and not above the cell's RED. A component-state row (locale menu, phone sheet, dialogs) closes at 0.000000
  under the accepted mask (D39). The RED reference is the Gate run (`design-report.md`), the P6-Fix-Calc tab baseline
  (`../P6-Fix-Calc/red-baseline-report.md`), or the P6-Fix-Shell state baseline (`../P6-Fix-Shell/red-states-report.md`).

## Result by page class (masked run)

| Class                       | Cells | Page height, new against old                     | Landmarks                 | Headings | Max ratio, unmasked | Max ratio, masked |
| --------------------------- | ----: | ------------------------------------------------ | ------------------------- | -------- | ------------------: | ----------------: |
| landing                     |    12 | +0.48 to +0.92 percent                           | equal                     | equal    |            0.156550 |          0.154164 |
| browse                      |    12 | equal at every cell                              | equal                     | equal    |            0.020985 |          0.020580 |
| tools index                 |    12 | equal at every cell                              | equal                     | equal    |            0.069653 |          0.069133 |
| AI benchmark                |    12 | +0.04 to +0.41 percent                           | equal                     | equal    |            0.141327 |          0.141063 |
| calculator                  |    12 | +0.06 to +0.62 percent                           | count equal, kinds differ | equal    |            0.278764 |          0.278446 |
| calculator savings tab      |    12 | -0.15 to +0.14 percent                           | count equal, kinds differ | equal    |            0.403063 |          0.402558 |
| calculator minimum-role tab |    12 | -0.15 to +0.03 percent                           | count equal, kinds differ | equal    |            0.303692 |          0.303583 |
| calculator filters          |    12 | +0.29 to +0.71 percent                           | count equal, kinds differ | equal    |            0.216547 |          0.213679 |
| Learn home                  |     6 | -0.49 to +0.03 percent (the other cells equal)   | equal                     | equal    |            0.105287 |          0.103775 |
| course catalog              |     6 | +0.46 to +0.78 percent                           | equal                     | equal    |            0.290626 |          0.290560 |
| course landing              |     6 | +5.81 percent (the other cells equal)            | equal                     | equal    |            0.112754 |          0.112092 |
| paths hub                   |     6 | equal at every cell                              | equal                     | equal    |            0.021976 |          0.021840 |
| path category               |     6 | equal at every cell                              | equal                     | equal    |            0.026493 |          0.026294 |
| arc landing                 |     6 | +0.72 percent (the other cells equal)            | equal                     | equal    |            0.103127 |          0.099787 |
| path landing                |     6 | -0.43 to +0.74 percent                           | equal                     | equal    |            0.231894 |          0.231001 |
| section index               |     6 | +5.69 percent (the other cells equal)            | equal                     | equal    |            0.105472 |          0.104823 |
| lesson                      |     6 | +5.69 percent (the other cells equal)            | equal                     | equal    |            0.113291 |          0.112642 |
| legacy page                 |     6 | equal at every cell                              | equal                     | equal    |            0.011241 |          0.010696 |
| plain content page          |    12 | equal at every cell                              | equal                     | equal    |            0.009142 |          0.008195 |
| not found                   |    12 | equal at every cell                              | equal                     | equal    |            0.036623 |          0.021919 |
| locale menu open            |    12 | equal at every cell                              | equal                     | equal    |            0.000000 |          0.000000 |
| mobile sheet open           |     4 | equal at every cell                              | equal                     | equal    |            0.002348 |          0.002348 |
| search dialog open          |    12 | equal at every cell                              | equal                     | equal    |            0.053748 |          0.053748 |
| search dialog results       |    12 | -18.58 to -13.11 percent (the other cells equal) | equal                     | equal    |            0.480145 |          0.480145 |
| search dialog empty         |    12 | equal at every cell                              | equal                     | equal    |            0.025710 |          0.025710 |

"Kinds differ" for the calculator classes is the accepted D33 and D38 difference: the old page nests a second `main`,
and the new page has a calculator tabs `nav` in its place; the counts and the outlines are equal.

## The 21 fix rows

| Row    | Class                       | Result at `41c7c2c84`                                                                                                                                                                                                                                                      | Status                                    | Basis                                                                                                                      |
| ------ | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| P6S-02 | locale menu open            | all 12 cells 0.000000 under the mask                                                                                                                                                                                                                                       | closed                                    | D39                                                                                                                        |
| P6S-03 | mobile sheet open           | 4 cells 0.001623 to 0.002348; landmarks and headings equal; the differing pixels are the landing page under the 8 px backdrop margin (x 280 to 288)                                                                                                                        | closed at the 0.003 level, not 0.000000   | coordinator decision in the exceptions file, under the owner's decision of 2026-12-01 to follow every recommendation       |
| P6S-07 | landing                     | heights +0.48 to +0.92 percent; landmarks and headings equal; ratio at most 0.154 against RED 0.167 to 0.379                                                                                                                                                               | closed                                    | D32                                                                                                                        |
| P6P-05 | landing                     | same cells as P6S-07                                                                                                                                                                                                                                                       | closed                                    | D32                                                                                                                        |
| P6L-01 | Learn home                  | -0.49, +0.03, and equal; structure equal; ratio at most 0.104                                                                                                                                                                                                              | closed                                    | D32                                                                                                                        |
| P6L-03 | course landing              | 375 equal; 768 and 1280 +5.81 percent (1585 px against 1498 px); structure equal; ratio at most 0.112 (the en 768 dark cell, 0.112052, is above its Gate-run value 0.093481 and below the baseline RED 0.540455)                                                           | accepted residual                         | D46a (owner, 2026-12-04)                                                                                                   |
| P6L-04 | paths hub                   | heights equal; structure equal; ratio at most 0.022                                                                                                                                                                                                                        | closed                                    | D32                                                                                                                        |
| P6L-05 | path category               | heights equal; structure equal; ratio at most 0.026                                                                                                                                                                                                                        | closed                                    | D32                                                                                                                        |
| P6L-06 | arc landing                 | +0.72 percent at 375, equal otherwise; structure equal; ratio at most 0.100                                                                                                                                                                                                | closed                                    | D32                                                                                                                        |
| P6L-07 | path landing                | +0.35, +0.74, and -0.43 percent; structure equal; ratio at most 0.231                                                                                                                                                                                                      | closed                                    | D32                                                                                                                        |
| P6L-08 | path progress (behaviour)   | scenario AYB-064 passes at Unit, Integration, and E2E (`../P6-Fix-Learn/c3-green-progress-*.raw.txt`; the other failures in the Unit and Integration logs are the Calculator scenarios that were still red then)                                                           | closed                                    | scenario evidence                                                                                                          |
| P6P-04 | error mode                  | 12 of 12 cells run; the old app answers 404 and the new app 500 in every cell, so ratios (0.037 to 0.338) and heights compare unlike pages; the new page is pinned by `TestServerErrorPageSitsInsideTheShell`, `TestServerErrorPageCopiesTheOldErrorBoundary`, and AYB-072 | exception: the old 500 cannot be captured | D28 (return the probe, no source-only comparison), under the owner's decision of 2026-12-01 to follow every recommendation |
| P6P-07 | AI benchmark                | +0.04 to +0.41 percent at the six pairs; structure equal; ratio at most 0.141                                                                                                                                                                                              | closed                                    | D32                                                                                                                        |
| P6P-08 | calculator savings tab      | within -0.15 to +0.14 percent; landmark count and outline equal                                                                                                                                                                                                            | closed                                    | D32, D33 and D38                                                                                                           |
| P6P-09 | calculator savings tab      | same cells as P6P-08                                                                                                                                                                                                                                                       | closed                                    | D32, D33 and D38                                                                                                           |
| P6P-10 | calculator savings tab      | same cells as P6P-08                                                                                                                                                                                                                                                       | closed                                    | D32, D33 and D38                                                                                                           |
| P6P-11 | calculator minimum-role tab | within -0.15 to +0.03 percent; landmark count and outline equal                                                                                                                                                                                                            | closed                                    | D32, D33 and D38                                                                                                           |
| P6P-12 | calculator filters          | within +0.29 to +0.71 percent; landmark count and outline equal                                                                                                                                                                                                            | closed                                    | D32, D33 and D38                                                                                                           |
| P6C-09 | search dialog states        | open and empty cells equal in height and structure (ratios at most 0.054 and 0.026); results state equal in height in English (ratio 0.305) and 13.11 to 18.58 percent shorter in Indonesian (4 result rows against 7 for "go")                                            | accepted residual                         | D46b (owner, 2026-12-04): 2000-character clip, "go" ranking, and Indonesian result count                                   |
| P6G-02 | calculator default tab      | within +0.06 to +0.62 percent; landmark count and outline equal                                                                                                                                                                                                            | closed                                    | D32, D33 and D38                                                                                                           |
| P6G-03 | not found                   | heights, landmarks, and headings equal in all 12 cells; ratio at most 0.022                                                                                                                                                                                                | closed                                    | D32                                                                                                                        |

That is 21 rows: 17 closed, 1 closed at the 0.003 level, 2 accepted residuals, and 1 exception (P6P-04). (P6S-07 and P6P-05
share the landing cells, as do P6P-08 to P6P-10, so the table counts rows, not cells.)

## The 14 accepted rows

P6S-01, P6S-04, P6S-05, P6S-06, P6C-03, P6C-10, P6C-11, P6C-12, P6L-02, P6P-01, P6P-02, P6P-03, P6P-06, and P6G-01
are accepted by the owner's decision of 2026-12-01 (`owner-decision.md`). Their status is set to "accepted" in the
exceptions file in the same change as this table.

## Residuals the owner decided

- D46a (2026-12-04): +5.7 percent page height for the course landing, section index, and lesson at 768 and 1280
  (course landing 1585 px against 1498 px; section index and lesson 1617 px against 1530 px).
- D46b (2026-12-04): the search results keep the 2000-character clip, the "go" ranking, and the Indonesian result count.
- D38, option (a), accepted by the owner: the calculator's tabs `nav` in place of the old nested `main`.

## Owner decision

The owner decided on 2026-12-01 to follow every recommendation and, on 2026-12-04, accepted the residuals above.
No row of this table is "fix", so no unit is appended to Phase 6.
