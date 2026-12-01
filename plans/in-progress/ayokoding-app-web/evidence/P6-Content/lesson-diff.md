# Lesson class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `lesson`: `/en/learn/courses/accounting-foundations/drilling/overview`, 6 rows (widths 375, 768, 1280 by light and
dark). Pixel ratio is the old-versus-new difference; lower is closer. Regions is the count the pixel tool reported.

## Round 6 result (final head f56050b99, `final-design-parity-head/report.md`)

| Width | Theme | RED ratio | Final ratio | RED regions | Final regions | Heights (old and new)   |
| ----: | ----- | --------: | ----------: | ----------: | ------------: | ----------------------- |
|   375 | light |     0.278 |       0.073 |         534 |           199 | 375x1356 and 375x1328   |
|   375 | dark  |     0.275 |       0.071 |         550 |           200 | 375x1356 and 375x1328   |
|   768 | light |     0.317 |       0.296 |         982 |           401 | 768x1530 and 768x1160   |
|   768 | dark  |     0.315 |       0.295 |         993 |           394 | 768x1530 and 768x1160   |
|  1280 | light |     0.361 |       0.344 |         898 |           403 | 1280x1530 and 1280x1055 |
|  1280 | dark  |     0.360 |       0.343 |         915 |           404 | 1280x1530 and 1280x1055 |

Mean ratio: RED 0.318, final 0.237. Every row is below its RED value. Only the 375 rows are far below RED; the 768 and
1280 rows are 5 to 7 percent below RED and still well above the noise floor (tolerance 1).

## What round 6 changed

- The progress chrome is in the lesson template: the course context bar (72px, 16px below the breadcrumb), the reserved
  storage-notice line (20px), the last-updated line (20px, 32px below the body), and the bordered previous, toggle, and
  primary action row (81px, 48px below the last-updated line). The geometry is checked at 1280px in three browsers by
  `lesson-chrome.spec.ts` (GREEN, see `round6-chrome-geometry-green-3.raw.txt`).
- The chrome rules are scoped under `article.article-body` in `site.css`. The article's prose rules for paragraphs and
  links are more specific than a bare class, so the unscoped margins and colours did not apply.
- The old-app cause 1 (108px of progress chrome above the h1) is removed. The cause 2 block (previous and next row) is
  present now and is sized to the old row.

## Residual

- The height difference is still present: 375 is 28px short (1328 against 1356), 768 and 1280 are short because the old
  sticky sidebar extends the document (P6C-02, cause 3 below).
- The 768 and 1280 ratios (0.296 and 0.344) are not isolated to a cause in this round. The whole-page capture mixes the
  sidebar, the article, and the chrome, and no per-region split was taken.
- Structure differs in all six rows (P6C-03).
- Owner decision: pending. The row status is in `evidence/P6-Harness/design-parity-exceptions.md`.

## Earlier attempts (rounds 1 to 5), light theme; dark follows within 0.01

| Stage (run file)                                                       | 375 light | 768 light | 1280 light | What changed                                                                                    |
| ---------------------------------------------------------------------- | --------: | --------: | ---------: | ----------------------------------------------------------------------------------------------- |
| RED baseline (`red-baseline-report.md`)                                |     0.278 |     0.317 |      0.361 | none (start of P6-Content)                                                                      |
| Before the fix round (earlier evidence)                                |     0.332 |     0.348 |      0.367 | committed lesson, sidebar, and breadcrumb work                                                  |
| A1 article width and h1/h2 spacing (`checkpoint-report.md`)            |     0.363 |     0.352 |      0.365 | `article.article-body` max-width none; h1 800 weight, -0.025em, margin 0 0 1.5rem; h2 2em 0 1em |
| A2 prose wrapper and sidebar category groups (`checkpoint2-report.md`) |     0.398 |     0.355 |      0.367 | body in `div.prose-body` with first and last child margins 0; courses grouped by category       |
| A3 breadcrumb list reset (`head3-report.md`, commit 643a53bac head)    |     0.421 |     0.354 |      0.366 | trail `ol` and `li` reset the prose list margins, padding, and markers (specificity 0,2,3)      |
| Round 6 final (`final-design-parity-head/report.md`)                   |     0.073 |     0.296 |      0.344 | chrome markup, scoped chrome CSS, course count and primary action in `progress.ts`              |

Each attempt is kept, including the ones that raised the ratio. A2 and A3 raised the 375 ratio, because they moved the
new content further from the old content before the chrome existed. Round 6 reversed that at 375.

## Measured causes (earlier rounds, still the basis for the residual)

1. Progress chrome above the title: removed in round 6 (see above).
2. Blocks below the body: the previous and next row exists now. Its sizes match the old row at 1280.
3. Page height: the old sticky sidebar is taller than the viewport and extends the document to 1530px at 768 and 1280,
   while its footer ends at 1160 and 1055. Matching the old overflow would replicate a layout defect, so this stays a
   residual (P6C-02).
4. The 375 paragraph count: the old page has five paragraphs in the article and the new page had four. The extra
   paragraph was the storage notice, which the round-6 template now reserves.

## Residual rows

P6C-01 (lesson ratio, now below RED at every width, residual at 768 and 1280), P6C-02 (heights; cause 3), P6C-03
(structure), in `evidence/P6-Harness/design-parity-exceptions.md`. P6C-04 (article width) is closed: the article matches the
old width at 375, 768, and 1280 (`fix-crumb-probe.raw.txt`).

## Round 7 result (final head 219a477ea, `round7-head-final-design-parity/report.md`)

Pixel ratio, light and dark. RED is `red-baseline-report.md`, round 6 is `final-design-parity-head/report.md`.

| Width | Theme |   RED | Round 6 | Round 7 final |
| ----: | ----- | ----: | ------: | ------------: |
|   375 | light | 0.278 |   0.073 |         0.042 |
|   768 | light | 0.317 |   0.296 |         0.295 |
|  1280 | light | 0.361 |   0.344 |         0.343 |
|   375 | dark  | 0.275 |   0.071 |         0.040 |
|   768 | dark  | 0.315 |   0.295 |         0.293 |
|  1280 | dark  | 0.360 |   0.343 |         0.343 |

Every cell is at or below RED. The 375 ratio fell by 0.03 in each theme. The 375 document height now matches the old app
(1356 against 1356; it was 1328 before round 7). The round-7 changes to the footer, the nested list margins, and the
status margin were not isolated one by one, so their share of the 375 change is not measured.

Heights, old against new (`round7-probe-height-2.raw.txt`, `round7-page-height-green-3.raw.txt`):

| Width |  Old |  New | Note                                                                                 |
| ----: | ---: | ---: | ------------------------------------------------------------------------------------ |
|   375 | 1356 | 1356 | matches                                                                              |
|   768 | 1530 | 1160 | old sidebar tree is not clipped; its tail runs 370px past the footer (see isolation) |
|  1280 | 1530 | 1055 | same cause, 475px past the footer                                                    |

Structure, before and after (landmark roles from the old and new DOM, `round7-probe-structure.raw.txt` and
`round7-probe-structure-after.raw.txt`):

- Before: the new page had two extra navigations before `main`: the locale switch (`nav[aria-label="locale"]`) and
  the closed mobile panel (`nav` labelled Main menu). Labels were lowercase: `primary`, `table of contents`, `footer`.
- After: the role sequence equals the old app's, `header, nav, main, aside, nav, nav, nav, nav, aside, nav, footer, nav`.
  Labels are `Primary`, `Table of contents`, `Footer`. Heading levels were already identical and still are.
- The harness Structure column for this class now reports focus-order differences only (21 old against 19 new at 375).
  Focus is outside the landmark and heading scope of P6C-03.

Isolation step for the 768 and 1280 residual (P6C-01), one step only: the largest measured mismatch is the height band
below the footer, 370px at 768 and 475px at 1280. It is the old sidebar's unclipped tree (`nav` 1611px at 768, against a
footer bottom of 1160). That band is the largest region the probes found. A pixel-level localisation of the diff was not
run. Matching it would replicate the overflow, so it is recorded as a judgment for the coordinator, not fixed.

Residual rows: P6C-01 (ratio, below RED everywhere), P6C-02 (sidebar sub-case, judgment), P6C-03 (focus order, outside
scope). See `evidence/P6-Harness/design-parity-exceptions.md`.
