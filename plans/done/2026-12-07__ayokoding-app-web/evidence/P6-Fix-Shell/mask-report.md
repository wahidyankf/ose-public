# Accepted-difference mask report (D27)

Unit: `P6-Fix-Shell`, box "RED (harness mask, test-support)". The mask mode is `DESIGN_PARITY_MASK=accepted`; the list
of masked rows and their selectors is in `accepted-masks.md`. Runs use `DESIGN_PARITY_MODE=baseline` at tolerance 1,
on the landing class (`--grep landing`, 30 cells: 12 landing, 6 course landing, 6 arc landing, 6 path landing) and on
the not-found class (`--grep 'not found'`, 12 cells). Each run went through HIPPO under the shared port lock.

## Mechanism, and a deviation from the literal D27 wording

The first version passed each capture's own accepted-row elements to Playwright's `mask` option. It did not remove the
differences. An element on the old site and the same row's element on the new site sit at different positions and sizes,
so each capture painted its pink box where the other capture had page content, and the difference stayed. The first
masked landing run (superseded; its log was overwritten by the run below) showed it:

| Cell (landing, en, 375, light)     | Unmasked | Masked, per-capture mask (superseded) |
| ---------------------------------- | -------: | ------------------------------------: |
| Pixel ratio                        | 0.378905 |                       0.385682 (rose) |
| Regions over the theme control     |        1 |                                     1 |
| Regions over the header nav links  |        0 |                                     0 |
| Regions over the footer About link |       38 |                                     2 |

The same superseded run listed 3 regions over the header nav links at 768 and at 1280 (en, light). The mask pixels
themselves created differences.

The mask now paints the same rectangles into both captures. Each site's accepted-row elements are measured
(`measureMasks`). Their boxes, from both sites, are painted as absolutely positioned rectangles on the document root of
each page (`paintMasks`). Playwright's screenshot `mask` option then covers those rectangles in both captures
(`captureBoth`). The rectangles are identical on both sides, so the accepted elements are excluded from both captures
at the same pixels.

This is not the literal wording of D27. D27 says the harness passes "the elements of those rows" to Playwright's `mask`
option "in both captures". The elements are still masked in both captures, through the rectangles of both sites. The
owner should confirm or veto this (D27 is an agent decision, owner may veto at the Phase 6 Gate re-check).

## Results

Landing class (12 cells). Regions over the masked elements (nav, theme control, footer About) are 0 in all 12 cells
of the masked run. In the unmasked run the nav links show 0 to 7 regions per cell, the theme control 1, and the footer
About link 0 to 40. The ratio falls in every cell, but no landing cell reaches the floor: the remaining differences are
the landing layout and heights (P6S-07, P6P-05, the GREEN units).

| Locale | Width | Theme | Ratio unmasked | Ratio masked | Regions unmasked | Regions masked | Heights (old and new, unchanged) |
| ------ | ----: | ----- | -------------: | -----------: | ---------------: | -------------: | -------------------------------- |
| en     |   375 | light |       0.378905 |     0.376377 |              701 |            683 | 375x2415 and 375x2545            |
| en     |   375 | dark  |       0.260613 |     0.258153 |              764 |            745 | 375x2415 and 375x2545            |
| en     |   768 | light |       0.231407 |     0.229793 |              694 |            670 | 768x1654 and 768x1713            |
| en     |   768 | dark  |       0.166574 |     0.164986 |              712 |            687 | 768x1654 and 768x1713            |
| en     |  1280 | light |       0.227854 |     0.226594 |              875 |            862 | 1280x1546 and 1280x1625          |
| en     |  1280 | dark  |       0.166504 |     0.165260 |              900 |            886 | 1280x1546 and 1280x1625          |
| id     |   375 | light |       0.348234 |     0.345429 |              705 |            681 | 375x2619 and 375x2729            |
| id     |   375 | dark  |       0.239851 |     0.237097 |              766 |            739 | 375x2619 and 375x2729            |
| id     |   768 | light |       0.248481 |     0.246764 |              847 |            816 | 768x1782 and 768x1833            |
| id     |   768 | dark  |       0.182128 |     0.180424 |              882 |            846 | 768x1782 and 768x1833            |
| id     |  1280 | light |       0.243491 |     0.242194 |              990 |            970 | 1280x1606 and 1280x1685          |
| id     |  1280 | dark  |       0.177399 |     0.176110 |             1012 |            990 | 1280x1606 and 1280x1685          |

Other classes in the masked landing run. Regions over the accepted elements are 0 for the arc landing class. Course
landing and path landing still show residual regions over the footer About link (1 per cell at course landing; 0 to 21
per cell at path landing). Those regions are larger layout differences in the page's lower part that contain the footer
box; the mask does not remove them. The landing class is the one this box asks about.

Not-found class (`--grep 'not found'`, 12 cells, masked). The P6P-03 selector matches 3 elements on each side in every
Indonesian cell (`.not-found-body h1`, `.not-found-body nav a` x2 on the new site; `main h2`, `main p`, and
`main a` "Go Home" on the old site). English cells have no P6P-03 selector. Regions over those elements are 0 at 375 and
1 at 768 and 1280 (the page height differs there, so one region covers the copy).

## Runs

| Log (under this folder)     | Command                                                                                        | Exit | Result                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------- | ---: | --------------------------------------------------------------- |
| `mask-unmasked-run.raw.txt` | `design-parity.spec.ts`, `DESIGN_PARITY_MODE=baseline`, tolerance 1, `--grep landing`, no mask |    0 | 30 passed; report in `local-tmp/p6-fix-shell/landing-unmasked/` |
| `mask-run.raw.txt`          | same, `DESIGN_PARITY_MASK=accepted`                                                            |    0 | 30 passed; report in `local-tmp/p6-fix-shell/landing-masked/`   |
| `mask-notfound-run.raw.txt` | same, `DESIGN_PARITY_MASK=accepted`, `--grep 'not found'`                                      |    0 | 12 passed; report in `local-tmp/p6-fix-shell/notfound-masked/`  |

The unmasked run was made twice on two code versions (the superseded per-capture mask version, and the paired version).
The unmasked numbers match in both: the mask code paths do not change an unmasked capture. The log of the first
unmasked run is not kept (it was overwritten by the rerun).

The RED state for this box is the unmasked run: it lists the header nav, theme control, and footer About regions
(counts above). The masked run removes the landing class's regions over those elements.

Owner decision: none is accepted or waived by this box. The mask is a harness tool; each row stays open until the
closing runs of this unit, and the owner reviews the rows at the Phase 6 Gate re-check.
