# Phone sheet GREEN: sheet diff

**Change.** The phone navigation sheet now holds the old drawer's content: the primary links, the content tree of the locale (built by the same `sidebarTree` builder as the sidebar), the "Drawer width" presets 280 and 360 px with their hint, and a browser script that stores the reader's choice under `ayokoding-mobilenav-width` (`assets/js/mobile-nav-width.ts`). The sheet's navigation elements are `div`, not `nav`, so the closed drawer adds no landmark (`TestLandmarkOutlineMatchesTheOldAppForEachPageKind` and `TestCalculatorLandmarks` require it). That choice is the cause of the open-sheet landmark gap below.

**Bindings.** Unit and Integration godog and E2E layers pass the two sheet scenarios (AYB-069, AYB-070). The browser Vitest for the width script passes 105 of 105 with coverage (`c3-green-width-vitest.raw.txt`). Logs: `c3-green-sheet-run.raw.txt`.

**Harness rows** (`mobile sheet open`, landing route at 375 px, 2 locales, 2 themes; `final-report.md`, `final-masked-report.md`; RED from `red-states-report.md`):

| Locale | Theme | RED      | Final unmasked | Final masked (D27) | Heights old / new | Landmarks old / new | Headings old / new | Focus old / new |
| ------ | ----- | -------- | -------------- | ------------------ | ----------------- | ------------------- | ------------------ | --------------- |
| en     | light | 0.307546 | 0.073635       | 0.073465           | 2415 / 2415       | 6 / 5               | 14 / 13            | 30 / 30         |
| en     | dark  | 0.213521 | 0.061577       | 0.061406           | 2415 / 2415       | 6 / 5               | 14 / 13            | 30 / 30         |
| id     | light | 0.412362 | 0.239231       | 0.237912           | 2619 / 2619       | 6 / 5               | 15 / 14            | 31 / 24         |
| id     | dark  | 0.289437 | 0.169385       | 0.168065           | 2619 / 2619       | 6 / 5               | 15 / 14            | 31 / 24         |

**Reading.** The four sheet cells are below their RED values, and the page heights equal the old page. None is at 0.000000, which the D32 bar requires for this component-state row, so P6S-03 stays OPEN. The measured causes, each isolated to a source:

1. The page under the open sheet carries the landing body residual (0.044 to 0.084 with no state open, `landing-diff.md`). That residual alone places a floor under every state cell.
2. The open sheet has one landmark fewer than the old open drawer, and one heading fewer (en 13 against 14, id 14 against 15). The new navigation is `div`, which keeps the closed landmark count equal. The old open drawer adds a `nav` landmark. Adding the landmark only while the sheet is open needs a script-rendered landmark, which is a design decision (see the owner decisions).
3. In Indonesian, the open sheet exposes 24 focus entries against the old 31. The English sheet has the same 30 entries in both, so the gap is specific to the `id` sheet. Not yet isolated to a single entry; the cause is open.
4. The masked id light cell has one differing region that touches the theme control's rectangle (`final-masked-mask-report.md`, P6S-05 column `1 / 1 (1)`). D27 paints that rectangle into both captures, so it is shared by the mask. The region is recorded, not explained.

**Owner decisions for P6S-03:** (a) whether the component-state bar of D32 applies to the state difference alone, or to the whole capture (the landing body residual is non-zero); (b) whether the open sheet should add the `nav` landmark that the old drawer has (script-rendered while open, so the closed count stays equal).
