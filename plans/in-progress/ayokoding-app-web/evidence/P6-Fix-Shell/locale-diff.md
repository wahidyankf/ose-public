# Locale menu GREEN: locale diff

**Change.** The header locale links become a language menu: a ghost trigger (globe icon, the current language label from 640 px up) with `aria-label="Switch language"`, and a `role="menu"` list of English and Indonesia with the current one bold (`layout.html`, `site.css` locale rules, `setupLocaleMenu` in the layout script). The path and query string are kept by the existing `preserveLocaleSwitchHrefs`.

**Bindings changed for GREEN** (recorded in `c2-gherkin.md`): the E2E step "the reader switches locale" opens `[data-locale-trigger]` and clicks the Indonesian item; the Unit and Integration step "the reader chooses Indonesia" checks the Indonesian switch and the `window.location.search` script instead of a rendered `href="/id/browse"`, because the browser applies the path. The E2E layer proves the resulting URL.

**Proof of the menu (bdd layers).** `c3-green-locale-run.raw.txt`: the Unit and Integration locale scenarios pass; E2E on bdd-chromium passes the AYB-040 switch and the three locale scenarios.

## Harness rerun: locale menu open and every page class

Baseline mode, tolerance 1, full 197-cell inventory, run twice: unmasked (`local-tmp/p6-fix-shell/green-locale-unmasked/`) and masked with D27 (`local-tmp/p6-fix-shell/green-locale-masked/`). Both: 197 passed, exit 0. Raw log: `green-locale-harness.raw.txt`.

Pixel ratio of the `locale menu open` cells (the landing route, `/en` and `/id`):

| Locale | Width | Theme | RED      | GREEN unmasked | GREEN masked |
| ------ | ----- | ----- | -------- | -------------- | ------------ |
| en     | 375   | light | 0.390666 | 0.383934       | 0.381440     |
| en     | 375   | dark  | 0.262259 | 0.262561       | 0.260112     |
| en     | 768   | light | 0.240307 | 0.238088       | 0.236474     |
| en     | 768   | dark  | 0.167881 | 0.170190       | 0.168602     |
| en     | 1280  | light | 0.233483 | 0.232255       | 0.230995     |
| en     | 1280  | dark  | 0.167330 | 0.168919       | 0.167675     |
| id     | 375   | light | 0.359472 | 0.352473       | 0.349699     |
| id     | 375   | dark  | 0.241516 | 0.241592       | 0.238847     |
| id     | 768   | light | 0.256839 | 0.254101       | 0.252383     |
| id     | 768   | dark  | 0.183347 | 0.185988       | 0.184284     |
| id     | 1280  | light | 0.249227 | 0.248208       | 0.246911     |
| id     | 1280  | dark  | 0.178234 | 0.180108       | 0.178820     |

**Reading.** None of the 12 cells is at 0.000000, and the menu alone does not reach it. Each `locale menu open` cell is a full-page capture of the landing, so the landing differences (height, heading outline, path-card hue bars) fill the union of regions (`0, 14, <width>, <height>`). The page heights still differ from the old pages: en 375 new 2545 against old 2415; id 375 new 2729 against old 2619 (the "Size" column of the exceptions file is the union of the regions, 2531 and 2715, not the page height). The heading outline is 8 entries new against 13 old (en) and 14 old (id). The menu's own region is not separable from the landing on this route. The owner bar for P6S-02 therefore needs the landing GREEN before the open cells can reach 0.000000. P6S-02 stays open in `design-parity-exceptions.md` with that cause until then.

**Page classes.** Every one of the 196 cells moved against the RED baseline (`red-baseline/report.md`). The landing cells moved by at most 0.0016 (header change only). The other page classes moved by up to 0.0048 (plain content pages at id 375). The largest move, 0.19 on a calculator cell, is not caused by this change: the harness binary is built from the shared checkout, which also holds the Calc unit's uncommitted `site.css` hunks and other units' edits. Those movements are attributed to the shared working tree, not to the menu.

**Residual rows.** The landing structure rows stay open: `locale menu open`, `mobile sheet open`, and the landing classes with the heights and heading outline that the landing GREEN must change. The exceptions file is updated in the final rerun.

## Finding on P6S-04 (accepted, masked)

The new footer renders an About column in English (`footer[data-shell="footer"]` links to `/en/about-ayokoding`). The owner review row says the new site has no About link. This is recorded as a finding on P6S-04: accepted and masked under D27 (`accepted-masks.md`), not changed. The footer is not edited by this unit.

## Final run: locale menu open, after the landing fixes

Full design-parity target (`ayokoding-web-fe-e2e:test:e2e:design-parity`), tolerance 1, unmasked and then masked with D27: 197 passed in each run. Raw log: `final-run.raw.txt`; reports: `final-report.md` (unmasked) and `final-masked-report.md` (masked, with `final-masked-mask-report.md` for the element table). The landing changes are in `landing-diff.md`.

| Locale | Width | Theme | RED      | Final unmasked | Final masked (D27) |
| ------ | ----- | ----- | -------- | -------------- | ------------------ |
| en     | 375   | light | 0.390666 | 0.091655       | 0.091483           |
| en     | 375   | dark  | 0.262259 | 0.074569       | 0.074396           |
| en     | 768   | light | 0.240307 | 0.091212       | 0.090577           |
| en     | 768   | dark  | 0.167881 | 0.064504       | 0.063872           |
| en     | 1280  | light | 0.233483 | 0.056513       | 0.056105           |
| en     | 1280  | dark  | 0.167330 | 0.047492       | 0.047086           |
| id     | 375   | light | 0.359472 | 0.085720       | 0.085561           |
| id     | 375   | dark  | 0.241516 | 0.071668       | 0.071508           |
| id     | 768   | light | 0.256839 | 0.086592       | 0.085983           |
| id     | 768   | dark  | 0.183347 | 0.062930       | 0.062322           |
| id     | 1280  | light | 0.249227 | 0.056678       | 0.056272           |
| id     | 1280  | dark  | 0.178234 | 0.047204       | 0.046799           |

**Reading.** All 12 cells are below their RED values, and the page heights and landmark count equal the old page (`landing-diff.md`). None is at 0.000000. The D32 bar requires 0.000000 for this component-state row, and the page under the open menu has its own residual of 0.044 to 0.084 with no menu open (the landing rows). The menu cannot reach zero while the body under it differs, so P6S-02 stays OPEN with these numbers. The owner must decide whether the component-state bar applies to the state difference alone or to the whole capture.

**Structure.** The locale menu cells have no landmark or heading difference against the old page. The `focus differ` entries (old 25 to 27, new the same count) remain in the header and are not in the closing bar.

**Build note.** The harness binary is built from the shared working tree, which then also held the Calc agent's uncommitted calculator files; they were committed later (`63148e665`, `557f6318e`). Those are calculator routes only and do not change the landing or the menu cells.
