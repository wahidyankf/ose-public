# Section index class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `section index`: `/en/learn/courses/accounting-foundations/drilling`, 6 rows (widths 375, 768, 1280 by light and
dark).

## Round 6 result (final head f56050b99, `final-design-parity-head/report.md`)

| Width | Theme | RED ratio | Final ratio | RED regions | Final regions | Heights (old and new)   |
| ----: | ----- | --------: | ----------: | ----------: | ------------: | ----------------------- |
|   375 | light |     0.087 |       0.072 |         177 |           134 | same                    |
|   375 | dark  |     0.077 |       0.062 |         185 |           139 | same                    |
|   768 | light |     0.518 |       0.297 |         459 |           309 | 768x1530 and 768x1147   |
|   768 | dark  |     0.518 |       0.295 |         460 |           303 | 768x1530 and 768x1147   |
|  1280 | light |     0.502 |       0.339 |         457 |           304 | 1280x1530 and 1280x1055 |
|  1280 | dark  |     0.503 |       0.338 |         462 |           302 | 1280x1530 and 1280x1055 |

Mean ratio: RED 0.367, final 0.234. Every row is at or below its RED value, which is the closure rule the exceptions file
uses for P6C-05.

## What round 6 changed for this class

- The section body renders the generated child cards only when the authored body does not already link every child
  (`sectionCards` in `section_cards.go`). The `/drilling` body links its children, so the generated `ul.cards` is no
  longer rendered on this route, as in the old app.
- The pixel ratio did not move because of that change: head3 at 768 and 1280 was 0.298 and 0.339, and the final head is
  0.297 and 0.339. The card suppression is structural, and it is proved by the unit test
  (`TestSectionBodyThatLinksEveryChildHidesTheGeneratedCards`), the real-corpus integration scenario, and the e2e spec
  `section-children.spec.ts` (each child linked once, 3 browsers). It is not a pixel result.
- The last-updated line on a section page now uses the `.last-updated` rule (margin-top 2rem, the old `mt-8`). Its spacing is not measured separately; the geometry spec covers only the lesson page.

## Limits

- Whole-page capture. The section change is not isolated from the sidebar and breadcrumb changes in this file.
- The page is still above the noise floor (tolerance 1) at 768 and 1280. "At or below RED" is the only claim made here.

## Residual rows

P6C-02 (heights at 768 and 1280, the old sidebar overflow) and P6C-03 (structure) in
`evidence/P6-Harness/design-parity-exceptions.md`. P6C-05 (section ratio above RED at 375 in earlier rounds) stays
closed: round 6 is 0.072 light and 0.062 dark, against RED 0.087 and 0.077.

## Earlier results

Head3 (committed head 643a53bac, `head3-report.md`): 375 light 0.077, 768 light 0.298, 1280 light 0.339. The round-6 values
above are the same to within 0.001 at 768 and 1280 and 0.005 at 375.

## Round 7 result (final head 219a477ea, `round7-head-final-design-parity/report.md`)

| Width | Theme |   RED | Round 6 | Round 7 final |
| ----: | ----- | ----: | ------: | ------------: |
|   375 | light | 0.087 |   0.072 |         0.043 |
|   768 | light | 0.518 |   0.297 |         0.296 |
|  1280 | light | 0.502 |   0.339 |         0.338 |
|   375 | dark  | 0.077 |   0.062 |         0.034 |
|   768 | dark  | 0.518 |   0.295 |         0.294 |
|  1280 | dark  | 0.503 |   0.338 |         0.337 |

Every cell is at or below RED. The 375 height matches the old app (800 against 800). At 768 and 1280 the old document is
1530px and the new one is 1147 and 1055px. The cause is the same unclipped old sidebar tree as the lesson (see
`lesson-diff.md`, round 7), so it is a judgment for the coordinator, not a fix.

Structure, before and after: the section template had no table-of-contents column. The new page's landmark roles were
`header, nav, nav, nav, main, aside, nav, nav, footer, nav`. Round 7 adds the empty `aside.toc-rail`, so the roles are
now `header, nav, main, aside, nav, nav, aside, footer, nav`, equal to the old app's. The Structure column now shows
focus-order differences only (16 old against 16 new at 375).
