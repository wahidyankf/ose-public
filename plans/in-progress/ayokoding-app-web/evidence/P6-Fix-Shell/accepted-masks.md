# Accepted-difference masks (D27)

A closing run sets `DESIGN_PARITY_MASK=accepted`. The harness measures the elements of the rows below on both sites, then
paints the same rectangles (the element boxes of both sites) into each capture and passes them to Playwright's
screenshot `mask` option. Per-capture masks on non-coincident boxes leave the difference in place, so the rectangles
are shared (see `mask-report.md`). RED and noise runs never mask. The mask code is
`ACCEPTED_MASKS` in `apps/ayokoding-web-fe-e2e/tests/e2e/support/design-parity.ts`. The spec refuses a masked run
unless `evidence/P6-Gate/owner-decision.md` records each masked row as `accepted`.

| Row    | Owner decision | Element(s) masked                                                                                                                                                                                                               | Samples                                 |
| ------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| P6S-01 | accepted       | `nav[aria-label="Primary"] a` (the header primary links: Learn and Tools in the old app, Home and Courses in the new app)                                                                                                       | every sample                            |
| P6S-05 | accepted       | `button[aria-label="Toggle theme"], button[data-theme-toggle]` (the old theme dropdown trigger, the new two-state toggle)                                                                                                       | every sample                            |
| P6S-04 | accepted       | `footer a[href*="about-ayokoding"], footer a[href*="tentang-ayokoding"]` (the footer About link)                                                                                                                                | every sample                            |
| P6P-03 | accepted       | not-found copy in the Indonesian sample: `.not-found-body h1, .not-found-body nav a` (new), and `main h2:has-text("Page Not Found")`, `main p:has-text("does not exist or has been moved")`, `main a:has-text("Go Home")` (old) | the `not found` class, `id` locale only |

Rows P6S-02, P6S-03, P6S-07, and P6P-05 are fix rows and are never masked. No other accepted row has a mask: D27 names
exactly the four rows above, and the other accepted rows (P6S-06, P6C-03, P6C-10, P6C-11, P6C-12, P6L-02, P6P-01,
P6P-02, P6P-06, P6G-01) stay in the exceptions file as the owner accepted them.
