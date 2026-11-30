# Lesson class: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.
Class `lesson`: `/en/learn/courses/accounting-foundations/drilling/overview`, 6 rows (widths 375, 768, 1280 by light and
dark). Pixel ratio is the old-versus-new difference; lower is closer. Regions is the count the pixel tool reported.

## Result: not at RED at any width

The goal of the fix round was "at or below RED at every width and theme". That is not met. The lesson ratio is above RED
at all three widths in both themes. The residual is explained below, with evidence, and is recorded as P6C-01.

## Attempts, in order (light theme; dark follows within 0.01)

| Stage (run file)                                                       | 375 light | 768 light | 1280 light | What changed                                                                                    |
| ---------------------------------------------------------------------- | --------: | --------: | ---------: | ----------------------------------------------------------------------------------------------- |
| RED baseline (`red-baseline-report.md`)                                |     0.278 |     0.317 |      0.361 | none (start of P6-Content)                                                                      |
| Before this fix round (earlier evidence)                               |     0.332 |     0.348 |      0.367 | committed lesson, sidebar, and breadcrumb work                                                  |
| A1 article width and h1/h2 spacing (`checkpoint-report.md`)            |     0.363 |     0.352 |      0.365 | `article.article-body` max-width none; h1 800 weight, -0.025em, margin 0 0 1.5rem; h2 2em 0 1em |
| A2 prose wrapper and sidebar category groups (`checkpoint2-report.md`) |     0.398 |     0.355 |      0.367 | body in `div.prose-body` with first and last child margins 0; courses grouped by category       |
| A3 breadcrumb list reset (`head3-report.md`, commit 643a53bac head)    |     0.421 |     0.354 |      0.366 | trail `ol` and `li` reset the prose list margins, padding, and markers (specificity 0,2,3)      |

The final code head, 812a5fb22 (a test-only typing fix on top of 643a53bac), reproduces the A3 values row for row
(`head4-report.md`, identical to `head3-report.md`).

Each attempt is kept, including the ones that raised the ratio. A2 raised the 375 ratio, and A3 raised it again. A3 is
correct on its own terms (the trail is now the old 20px row, proved by `643a53bac` and its e2e spec), but the change
moved the new content 14px further from the old content, so the 375 ratio rose.

## Per-row, RED to head3

| Width | Theme | RED ratio | Head3 ratio | RED regions | Head3 regions | Heights (old and new, head3) |
| ----: | ----- | --------: | ----------: | ----------: | ------------: | ---------------------------- |
|   375 | light |     0.278 |       0.421 |         534 |           430 | 375x1356 and 375x973         |
|   375 | dark  |     0.275 |       0.418 |         550 |           436 | 375x1356 and 375x973         |
|   768 | light |     0.317 |       0.354 |         982 |           929 | 768x1530 and 768x1147        |
|   768 | dark  |     0.315 |       0.352 |         993 |           932 | 768x1530 and 768x1147        |
|  1280 | light |     0.361 |       0.366 |         898 |           740 | 1280x1530 and 1280x1055      |
|  1280 | dark  |     0.360 |       0.366 |         915 |           746 | 1280x1530 and 1280x1055      |

Regions fell from 4872 to 4213 across the six rows. Every row's ratio is above RED. Heights differ in every row (P6C-02).

## Measured causes of the residual

The measurements are from the focused probe (`fix-crumb-probe.raw.txt`) and the position probe (`fix-measure-r4.raw.txt`),
at 375 and 1280, on the same route, old app on 3101 and new app on 3191.

1. Progress chrome above the title. The old lesson renders a context bar (`nav.mb-4.flex.min-h-[4.75rem]`, 72px plus
   16px margin, at y 133) and a 20px notice (`p.h-5`, at y 221) between the breadcrumb and the h1 (y 241). The new lesson
   has neither, so its h1 sits at y 133 after A3. The offset is 108px at every width. The context bar reads learning
   progress (`ContextBar`, `StorageNotice`); this is learning-progress scope (`delivery.md`, around the E1 and E6 items),
   not a CSS change.
2. Blocks below the body. The old lesson has a 20px note at y 581 (`p.mt-8`) and a previous and next block at y 649
   (`nav.mt-12`, 81px). At 1280 the new article ends after its progress region, and it renders the previous and next
   block only when the route has a neighbour or a path (`lesson.html`, the `{{if or .Prev.URL .Next.URL .PathActive}}`
   guard). The block is absent in the new render of this route. Why it is absent (no neighbour in the new corpus, or the
   guard) is not verified here; either way it is not a styling gap.
3. Page height. The old sticky sidebar is taller than the viewport and extends the document to 1530px at 768 and 1280,
   while its footer ends at 1160 and 1055. The new rail is clipped inside its own box, so the document is 1147 and 1055.
   Matching the old overflow would replicate a layout defect, so this stays a residual (P6C-02).
4. The 375 paragraph count. The old page has five paragraphs in the article and the new page has four. The extra old
   paragraph is the notice in cause 1.

## Decision

- The lesson ratio is above RED at every width. Causes 1 and 2 are learning-progress and content-corpus differences and
  cannot be closed by styling inside P6-Content. Closing them needs the context bar and notice rendered from progress
  state, which is a separate delivery item, or a decision to accept them.
- Owner decision needed: implement the progress context bar and storage notice in the Go lesson template, or accept
  P6C-01 as a residual of the learning-progress scope. This round does not fake the 108px.

## Residual rows

P6C-01 (lesson above RED at every width; causes 1 and 2), P6C-02 (heights; cause 3), P6C-03 (structure), in
`evidence/P6-Harness/design-parity-exceptions.md`. P6C-04 (article width) is closed: the article matches the old width
at 375, 768, and 1280 (`fix-crumb-probe.raw.txt`).
