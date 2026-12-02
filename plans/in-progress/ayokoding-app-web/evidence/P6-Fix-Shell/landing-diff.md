# Landing GREEN: landing diff

**Change.** The landing hero, path cards, explore cards, and tools teaser now match the old landing's geometry. The edits are in `apps/ayokoding-web/internal/web/assets/css/site.css` (landing rules only) and in the path hue work already committed in `88d448637`. The main column of the landing has no padding, and the landing's sections carry their own, as the old page does.

**Causes found and fixed** (measured with `landing-heights.raw.txt` and `landing-internals.raw.txt`):

1. `main` padding. The shell gives `main` `1.25rem 1rem 3rem` below 768 px and `2rem 1rem 4rem` from 768 px. The old landing has none. The gap above the hero was 20 px (or 32 px at 1280) and the gap above the footer was 48 px (or 64 px). Fixed with `main:has(> .landing-hero) { padding: 0 }`.
2. The 16 px side padding of `main` narrowed the landing column to 295 px against the old 327 px. The intro wrapped to five lines (140 px) instead of four (112 px), and the teaser heading wrapped to two lines (+32 px). Fixed by the same reset.
3. Path card rhythm. The new title used a line box of 18 px, and the old `text-lg` title used 28 px, so two-line titles were 20 px shorter. The new card used an 8 px grid gap, and the old one used 6 px steps with none. The badge was 12 px at weight 500, and the old one was 11 px at weight 700. Fixed by the landing card rules (`.landing-path-grid .card`, `.card-title`, `.card-description`, `.card-badge`).
4. Explore card step. The old section card keeps 8 px below its description, and the new card did not. That is 8 px per grid row (16 px at 375 with two rows, 24 px at 375 with three rows in id). Fixed with `.landing-explore .card-description { margin-bottom: 0.5rem }`.

**Heights** (`landing-heights.raw.txt`, page height in px; old against new, both equal):

| Locale | 375 old / new | 768 old / new | 1280 old / new |
| ------ | ------------- | ------------- | -------------- |
| en     | 2415 / 2415   | 1654 / 1654   | 1546 / 1546    |
| id     | 2619 / 2619   | 1782 / 1782   | 1606 / 1606    |

The 1 percent bar is met in every cell, with zero difference. The section heights of the hero, explore, and teaser match the old ones too (en 375: 1270, 340, 346 in both).

**Pixel ratios** (`final-report.md`, `final-masked-report.md`; tolerance 1; RED from `red-fix-rows.md`):

| Locale | Width | Theme | RED      | Final unmasked | Final masked (D27) |
| ------ | ----- | ----- | -------- | -------------- | ------------------ |
| en     | 375   | light | 0.378905 | 0.083721       | 0.083549           |
| en     | 375   | dark  | 0.260613 | 0.069570       | 0.069396           |
| en     | 768   | light | 0.231407 | 0.083817       | 0.083183           |
| en     | 768   | dark  | 0.166574 | 0.060465       | 0.059833           |
| en     | 1280  | light | 0.227854 | 0.051766       | 0.051359           |
| en     | 1280  | dark  | 0.166504 | 0.044899       | 0.044493           |
| id     | 375   | light | 0.348234 | 0.079018       | 0.078860           |
| id     | 375   | dark  | 0.239851 | 0.066169       | 0.066009           |
| id     | 768   | light | 0.248481 | 0.080546       | 0.079937           |
| id     | 768   | dark  | 0.182128 | 0.057525       | 0.056916           |
| id     | 1280  | light | 0.243491 | 0.051810       | 0.051404           |
| id     | 1280  | dark  | 0.177399 | 0.044438       | 0.044033           |

Every cell is below its RED value. The pixel ratio is recorded for each cell, as D32 asks.

**Structure** (`final-report.md`, structure column): the landing rows show no landmark difference and no heading-outline difference against the old page, so the heading outline is equal (13 entries in English, 14 in Indonesian, as the owner bar requires). The new site is flagged `heading h3 follows h1`. The old landing has the same h1 to h3 jump (its path card titles follow its h1 directly), so the outline equals the old page and the flag is inherited, not a regression. The `focus differ` entries (old 23 to 25, new the same count) remain in the header and footer and are not in the closing bar.

**Residual.** The ratio is not zero for any landing cell. D32 requires zero only for component-state rows, so this does not block the page-level rows. The landing body residual is 0.044 to 0.084, and it is the floor that the locale-menu and sheet state rows inherit (`locale-diff.md`, `sheet-diff.md`).

**Build note.** The run used the shared working tree, which then also held the Calc agent's uncommitted calculator files; they were committed later (`63148e665`, `557f6318e`). The landing cells do not render those files.
