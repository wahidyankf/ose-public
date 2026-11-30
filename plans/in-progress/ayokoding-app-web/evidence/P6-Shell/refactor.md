# P6-Shell REFACTOR

## Changes

1. Removed the header-scoped `:focus-visible` rule from `apps/ayokoding-web/internal/web/assets/css/site.css`. The
   general rule `button:focus-visible, a:focus-visible` (same outline, `var(--ayk-ring)`) already covers the header
   controls, so the scoped copy did nothing.
2. Checked the other repeated selectors in `site.css`. The rest are responsive overrides in different media contexts
   (for example the footer grid at 2, 3, and 4 columns), so they stay.
3. The Given step "a reader has opened the mobile navigation panel" now sets a phone viewport (375 by 800) before it
   loads the page. The menu opener and the panel are hidden at desktop widths by design. The step ran at the Playwright
   desktop default, so "the reader dismisses the panel with Escape" and "focus returns to its opener" failed in all
   three browsers. The failing run is kept as `c4-fe-e2e-test-e2e-first-run-fail.raw.txt`. The scenario text is
   unchanged.

## Verification

- Harness after the refactor: `final-run.raw.txt` (EXIT=0, 145 passed) and `final-report.md`. Its per-class regions and
  ratios equal the footer run (`footer-diff.md`) exactly, so the focus-rule removal changed no measured pixel.
- Tests after the refactor: C4 logs in this folder (`c4-*.raw.txt`), and the fe E2E rerun after step 3.
