# P6-Fix-Shell REFACTOR evidence

## What changed

Commit `a5b9052c1` (style(web): match the landing page height to the old landing) carries the landing CSS and
its refactor. The duplicate declarations removed from the landing path card and explore card are:

- `.landing-path-grid .card-title`: `font-size` and `font-weight` removed, because the shared
  `.entry-cards .card-title, .landing-path-grid .card-title` rule already sets them.
- `.landing-path-grid .card` description: `font-size: 0.875rem` and `line-height: 1.25rem` removed, because the
  shared description rule already sets them.

The rule set now carries one `main:has(> .landing-hero)` padding reset, one `.landing-path-grid .card` gap reset,
one path title rhythm rule, one badge rule, and one explore description margin.

## Header and phone sheet review

Commit `dfdb6ed0b` (refactor(ayokoding-web): merge the duplicate locale switch rule) merges the one true duplicate
in the shell. `[data-locale]` was declared at 287 (the base rule) and again at 326 (only `position: relative`). One
rule now carries both declarations. The locale switch is the header's locale control, so this is the header
duplicate.

A scan of every top-level selector in `site.css` that names the header, navigation, sheet, mobile, locale, brand, or
menu finds no other duplicate. The only other duplicate pair is `article.article-body .lesson-nav-primary` and
`.lesson-nav-toggle`, which belong to the lesson navigation and not to the header or the sheet, so they stay. The
sheet rules (`#mobile-nav` and its children) are declared once each.

Calc's uncommitted hunks in `site.css` (from line 3357 on) are not part of this unit and were not staged.

## Reruns after the refactor

| Scenario or gate                          | Command                                                                                                   | Result                                                                                                                                                                                                                             |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Harness, unmasked                         | `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1` via `ayokoding-web-fe-e2e:test:e2e:design-parity` | 197 passed (`refactor-run.raw.txt`)                                                                                                                                                                                                |
| Harness, masked                           | same, `DESIGN_PARITY_MASK=accepted`                                                                       | 197 passed (`refactor-run.raw.txt`)                                                                                                                                                                                                |
| Shell unit scenarios (AYB-068 to AYB-070) | `ayokoding-web:test:quick`                                                                                | exit 0 (`c4-test-quick.raw.txt`)                                                                                                                                                                                                   |
| Shell integration scenarios               | `ayokoding-web:test:integration`                                                                          | exit 0 (`c4-test-integration.raw.txt`)                                                                                                                                                                                             |
| Shell E2E scenarios                       | `ayokoding-web-fe-e2e:test:e2e`, three browsers                                                           | AYB-068 to AYB-070 pass on the real-corpus config on chromium, firefox, and webkit; AYB-040 (`@fixture`, same feature file) fails on the fixture config on all three browsers (`c4-e2e.raw.txt`), see the C4 note in `delivery.md` |

## Height and ratio check

The landing values match the pre-refactor final run exactly, so the dedupe changed no rendering. Landing unmasked
ratios: en 375 light 0.083721, dark 0.069570; en 768 light 0.083817, dark 0.060465; en 1280 light 0.051766,
dark 0.044899; id 375 light 0.079018, dark 0.066169; id 768 light 0.080546, dark 0.057525; id 1280 light
0.051810, dark 0.044438. All are below the RED baseline. Locale menu and sheet values also match the final run.

The closing run on the unit head, after the merge and the harness fix, gives the same landing, locale, and sheet
ratios and heights as this check (197 passed in each mode). Its per-row verdicts are in `closing-run.md`.
