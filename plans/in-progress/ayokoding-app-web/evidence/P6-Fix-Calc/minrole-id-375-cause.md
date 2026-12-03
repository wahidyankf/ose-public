# Minimum-role id 375 light: cause and fix (P6P-11)

## Cause

The minimum-role tab put the geo, household, school, and area filter groups before the baseline section. The old page puts
the baseline first (source control, hint, inputs, display currency, rank notes), then the filters, then the last-updated
line and the results. Because the two blocks swapped, every element below the tab description sat in a different place,
and the pixel ratio measured the whole swapped area (about 18.6 million differing pixels in the band 1000 to 1500 px).

The swap is not new in this unit. The pre-fix template at `31be06ee9` has the geo group at line 33 and the baseline section
at line 181, the same order as the tree before this change. The baseline source was also plain radio labels, not the old
segmented control (`calc-segment-option` was absent from the baseline section).

## Fix (test first)

- `TestCalculatorMinRoleSectionsFollowTheOldOrder` (`apps/ayokoding-web/internal/web/calculator_chrome_test.go`) was written
  first and failed with `the baseline and its rank notes must come before the filters` (baseline 27555, notes 35102,
  geo 19432 bytes into the page).
- The baseline block moves above the filters in `calculator-fragment.html`, the rank notes move to the end of the baseline
  section (they leave `calculator-minrole.html`), and the baseline source becomes a `calc-segment` with `calc-segment-option`
  labels. The test then passes.
- Spacing is set to the measured old values (`site.css`, the min-role rules only): the label and segment gap (4 px), the
  segment inset (4 px), the hint (14 px text, 4 px above, 16 px below), the label line height (20 px), the household group
  16 px below the geo group, the last-updated line 16 px below the filters, and the results 16 px below the last-updated line.
  Every rule is scoped to `.calc-baseline-section`, `.calc-baseline-row`, `.calc-baseline-source`, or
  `form:has(> .calc-baseline-section)`, so the cost, savings, and filters tabs are unchanged.

## Numbers

| Stage                               |                                  Id 375 light ratio | RED ratio | Height (old 55135) |
| ----------------------------------- | --------------------------------------------------: | --------: | -----------------: |
| Pre-fix refactor run (RED)          |                                            0.666947 |         - |              55018 |
| Row grouping and control sizes only |                                            0.684440 |         - |              55100 |
| Section order and segmented control | 0.6603 to 0.6729 (hint and label spacing still off) |         - |     55107 to 55121 |
| Spacing matched to old positions    |                                            0.304122 |  0.666947 |              55153 |

Final anchor positions (text top, old against new, 375 light, Indonesian): `anchors-final.txt` in this folder. The
baseline label, segments, hint, target row, display row, rank notes, last-updated line, and first card title match
the old page. The filter rows match once the 12 px row centring is accounted for (the label text sits 12 px below the
44 px row top on both pages).

Remaining difference: the page is 18 px taller than the old page (0.03 percent). The rest of the minimum-role page
(cards, rows, and footer) matches the old offsets within 1 px.

## Per-cell result after the fix

All twelve minimum-role cells meet D32 (`minrole-diff.md`, `final-r9-unmasked-d32.txt`, `final-r9-masked-d32.txt`).
