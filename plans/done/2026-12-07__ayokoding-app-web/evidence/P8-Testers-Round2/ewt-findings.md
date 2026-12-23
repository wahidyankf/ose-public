# Exploratory test findings, ROUND 2: ayokoding-web (new Go app)

Status: complete. Totals at the end.

## Session

- Charter: Round-2 exploratory pass over the new `apps/ayokoding-web` app after batch 1+2 fixed the
  Round-1 findings. Re-check every Round-1 EWT item, then run fresh tours (primary journeys in varied
  order, hostile input, both locales, 375 / 768 / 1280 px) to find what REMAINS.
- Build under test: `<home>/ose-projects/ose-public/worktrees/ayokoding-app-web` (branch
  `ayokoding-web-p8-round2`, at batch-2 commit `b68e69a94`), binary built from the worktree with the
  committed `build:assets` esbuild step, run as `ayokoding-web --port 3811 --site-url
  http://<loopback>:3811` from the worktree root (real corpus: content and manifests of
  `apps/ayokoding-www`). Port 3811 only; 3812/3813 belong to sibling testers.
- Sources used for expected results: `specs/apps/ayokoding/web/behaviours/**` (AYB-xxx scenarios),
  `plans/in-progress/ayokoding-app-web` (prd.md, tech-docs 005 decisions D25-D45), the preserved old
  behaviour in `specs/apps/ayokoding/www/**` and `apps/ayokoding-www/src/**` (read only), and the repo
  accessibility reference `.agents/skills/developing-frontend-ui/reference/accessibility.md`.
- State changes: only browser `localStorage` on the local origin (progress, theme), in throwaway
  browser contexts. No production data, no repository file touched. Server stopped by explicit PID at
  the end (see Totals).
- Not exercised: Firefox and WebKit (Chromium only); the YouTube embed (no external network in the
  sandbox); real touch devices; screen readers (live-region content checked through DOM only);
  `prefers-reduced-motion` and Windows high-contrast mode.
- Round-1 source: `evidence/P8-Testers/findings/ewt-findings.md` (EWT-01..EWT-22). Batch 1 (`60b2ebe0e`)
  and batch 2 (`b68e69a94`) are the fixes under test.
- Evidence: probe scripts in `/tmp/ewt-round2/probe*.cjs` (scratch, outside the repo); no screenshots
  kept (all observations are DOM/HTTP-assertable).

## Findings index

| ID    | Class | Severity | Summary                                                                                          |
| ----- | ----- | -------- | ------------------------------------------------------------------------------------------------ |
| R2-01 | (a)   | MEDIUM   | Indonesian catalog and path pages link to course pages that all answer 404 (EWT-10's other half) |
| R2-02 | (a)   | LOW      | A 20-digit gross salary still renders a 1.2e21 "Annual gross" with no warning (EWT-17 remains)   |
| R2-03 | (a)   | LOW      | Indonesian not-found page still has no explanatory sentence; English has one (EWT-14 remains)    |
| R2-04 | (c)   | LOW      | Breadcrumb labels are still slug-derived: "Api design", "Just Enough csharp" (EWT-18 remains)    |
| R2-05 | (c)   | LOW      | Deep sidebar labels still clip silently with no ellipsis; tooltip is the only recovery (EWT-19)  |
| R2-06 | (c)   | LOW      | Gap, unchanged: no print styles (EWT-20 remains)                                                 |
| R2-07 | (c)   | LOW      | Open question, unchanged: courses and paths are not searchable by name (EWT-22 remains)          |
| R2-08 | (c)   | LOW      | Locale menu falls back to the locale home even where a translated slug exists (new)              |

Classes: (a) real defect, (b) parity-with-old-app accepted difference, (c) suggestion. No (b) rows this
round.

## Findings

### R2-01 (a) MEDIUM: the Indonesian catalog offers 182 courses and every one answers 404; id path course links are all dead

- Route/viewport/locale/theme/state: `/id/learn/courses`, `/id/learn/paths/careers/*/*`,
  `/id/learn/paths/skills/*`, 1280 and 375, id, light.
- Steps:
  1. Open `/id/learn/courses`: it lists the full English catalog (`/id/learn/courses/<course>`, 182 links).
  2. Follow any of them (e.g. `/id/learn/courses/browser-automation-with-cdp`): the server answers 404
     with the localized not-found page (EWT-10's landing fix working as intended).
  3. Open `/id/learn/paths/careers/immediately-effective/software-engineer`: all 114 in-site
     `/id/learn/*` course links answer 404 (only one `/id/learn/*` link on the page answers 200).
- Actual: a scripted pass over all 182 id catalog course links found 182 non-200 (all 404); the same
  pass over the 182 en catalog links found 0 non-200. Id has no translated course lessons at all, so
  every course link the id learn section offers is a dead end.
- Expected: "A course with no pages in the locale is not offered as a course landing" (the Round-1
  EWT-10 scenario proposal). Batch 1+2 removed the id courses from the sitemap and made them answer a
  localized 404, but the id catalog and id path rows still link to them, so in-site navigation in the
  whole id learn section leads only to not-found pages.
- Evidence: `/tmp/ewt-round2` curl crawl output (182/182 id catalog links 404; 114/115 id path-page
  `/id/learn/*` links 404; 0/182 en catalog links broken).
- Medium, not high: each dead end lands on a usable localized 404 (usable navigation, no data loss),
  but it affects every course link in an entire locale section.

### R2-02 (a) LOW: a 20-digit gross salary renders a 1.2e21 "Annual gross" with no warning

- Route: `/en/tools/cost-of-living-calculator?tab=savings&gross=99999999999999999999`, 1280, en, light.
- Steps: open the URL and read the savings panel.
- Actual: the input echoes `100000000000000000000` and the page states "Annual gross:
  1,200,000,000,000,000,000,000 USD" with table rows computed from it and no warning. (Round 1 showed
  the saturated int64 maximum `9,223,372,036,854,775,807`; the value changed shape from saturation to
  float64 passthrough, but it is still a misleading finite estimate.) Negative, `abc`, blank and `NaN`
  inputs all correctly recover to the empty state (`value=""`); only the huge-magnitude input passes
  through. No `maxGross`/clamp exists in `internal/tools/calculator/urlstate.go` (`parseNonNegNumber`
  has no magnitude bound).
- Expected: "Invalid calculator input shows a recovered value or a message, never a misleading
  estimate". Source: `specs/apps/ayokoding/web/behaviours/tools/cost-of-living-calculator.feature`
  (AYB-052).
- Evidence: `curl` of the URL above (input value and "Annual gross" line).

### R2-03 (a) LOW: the Indonesian not-found page still has only a heading

- Route: any missing id page, e.g. `/id/tidak-ada-xyz`, 1280, id.
- Steps: open the URL and read `<main>`.
- Actual: main contains only the heading "Tidak ditemukan" plus navigation ("Beranda Kursus"); no
  explanatory sentence. `/en/nope` shows "The page you are looking for does not exist or has been
  moved." plus "Go Home / Courses". Both answer 404 with `Cache-Control: no-store`; the id title is
  correctly "Tidak ditemukan | AyoKoding" (EWT-13's id half is fixed).
- Expected: "the reader sees a localized not-found page with usable navigation". Source: AYB-031,
  `content-rendering-http.feature`. The English page meets it; the Indonesian page does not.
- Evidence: `curl` of `/id/tidak-ada-xyz` vs `/en/nope`, `<main>` text.

### R2-04 (c) LOW (suggestion): breadcrumb labels are still derived from the slug

- Route: `/en/learn/courses/api-design/learning/beginner` (also `just-enough-csharp`, id
  `cliftonstrengths`).
- Actual (unchanged from EWT-18): crumbs read "Api design", "Just Enough csharp", "Cliftonstrengths"
  while the sidebar and page use "API Design", "Just Enough C#". Markup is the `aria-label="Breadcrumb"`
  trail (P8-F5's excluded item is the markup, not the labels).
- No source pins the label format (the old label derivation was never verified), so this is not claimed
  as a defect; suggestion: name ancestors like the pages they link (sidebar titles already carry
  `title="..."` attributes with the correct names to source from).

### R2-05 (c) LOW (suggestion): deep sidebar labels still clip with no visual indication

- Route: `/en/learn/courses/just-enough-python/learning/beginner`, 768 and 1280, en.
- Actual: all 29 sidebar links now carry `title="..."` (the batch fix, verified: `titledCount: 29`),
  `overflow-x` is `visible` up the tree, and the resize separator widens the drawer. But the active
  "Beginner Examples" link still renders cut at the 250 px sidebar edge (`white-space: nowrap`,
  `text-overflow: clip`, `scrollWidth > clientWidth`) with no ellipsis, so a reader who does not hover
  (touch, keyboard) sees a truncated label with no indication it continues. Owner decision D44 keeps
  `overflow-x: clip`; suggestion: add `text-overflow: ellipsis` so the truncation is at least visible.
- Evidence: Playwright measurement on the live page (`clipped: true`, `textOverflow: clip`).

### R2-06 (c) LOW (gap, unchanged): no print styles

- Actual (unchanged from EWT-20): `grep -c '@media print'` over `internal/web/assets/css/site.css` is 0;
  the old app has no print classes either. Carried over as a specification gap with the Round-1
  Gherkin proposal; no new evidence.

### R2-07 (c) LOW (open question, unchanged): courses and paths are still not searchable by name

- Actual (unchanged from EWT-22): `q=Just Enough Python` returns lessons that mention Python and the
  tools, but no course landing or path page; the index still covers the content tree plus the two tools.
  Search itself is verified working in both locales (`cost of living`, `kalkulator`, `tolok ukur` all
  find the tools; `/{locale}/search?q=` and the Ctrl/Cmd+K dialog agree; `<script>` probe input is
  escaped in `value="&lt;script&gt;..."`). No defect claimed; question for the owner stands.

### R2-08 (c) LOW (suggestion, new): locale switch drops to the locale home even where a translation exists under another slug

- Route: `/en/about-ayokoding` and `/id/tentang-ayokoding`, 1280.
- Steps: open `/en/about-ayokoding`, read the "Bahasa Indonesia" menu item; open
  `/id/tentang-ayokoding`, read the "English" menu item.
- Actual: on `/en/about-ayokoding` the Indonesian item points to `/id` (home), not the existing
  `/id/tentang-ayokoding`; symmetrically the English item on `/id/tentang-ayokoding` points to `/en`,
  not the existing `/en/about-ayokoding`. (This is the EWT-21 fallback working: no menu destination
  404s anymore. The old app also never mapped renamed slugs; it 404d instead, so this is strictly
  better than the old behaviour.)
- Suggestion: map the known slug equivalents (`about-ayokoding` <-> `tentang-ayokoding`, and any other
  renamed pairs) so switching language keeps the translated page instead of restarting at home.

## Re-checked in Round 2 and now conforming (no finding)

- EWT-01: scripted pass over all 182 en course landings: every "Start course"/"Mulai kursus" target
  answers 200 (was 174 broken). Spot-checked `just-enough-python`, `sql-essentials`, `api-design`.
- EWT-02: with the six `data-lessons` keys seeded, the course page reads "Done / 6 of 6 pages done"
  and the path row for the same course reads "Done" (was "In progress" / "0 of 13"). The Overview
  page's mark control writes `data-page="just-enough-python/learning"`, a key inside the course's
  `data-lessons`, so no phantom seventh key can appear.
- EWT-03: `cost of living` (en), `kalkulator` and `tolok ukur` (id) all return the matching tool pages.
- EWT-04: tab links now carry the full shared state (`?tab=min-role&region=europe&country=de&adults=2&
  schoolkids=1&schooltype=private&area=rural`, verified by `curl`).
- EWT-05: dark-theme sweep re-run in a real browser with `theme=dark` stored: Reset 15+:1, Copy
  near-white on slate-800, sort slate-400 on near-black ~7.9:1, "tax-funded" badge ~7.9:1 (was 2.27:1),
  `.calc-negative` light red on near-black, all above WCAG AA 4.5:1. Copy buttons are now styled (no
  browser-default chrome).
- EWT-06: phone sheet (375 px) has `role=dialog aria-modal=true` with a label and moves focus into the
  sheet; Escape closes and restores focus to the opener.
- EWT-07: language menu has `role=menu`; Enter opens it, focus moves into the menu, ArrowDown reaches
  "Bahasa Indonesia", Escape restores focus.
- EWT-08: after ArrowRight on an "Area" radio the URL gains `?area=rural` and focus stays on
  `INPUT:area`, so a second arrow press works.
- EWT-09: toggling "Mark as complete/not complete" updates the top "N of 6 pages done" count and meter
  without a reload (6 of 6 -> 5 of 6 observed live).
- EWT-10 (landing half): `/id/learn/courses/just-enough-python` answers 404 with the localized
  not-found page, and no `/id/learn/courses/*` URL remains in `/sitemap.xml` (2543 URLs). The catalog
  half is R2-01 above.
- EWT-11: `[data-sidebar-group] > summary` is now a flex row with gap, uppercase semibold label,
  chevron `::before`, and the count `margin-left: auto` with `tabular-nums`.
- EWT-12: with `localStorage.theme = dark`, `document.documentElement` carries `data-theme="dark"` from
  the blocking head script and first-paint body background is the dark colour (no flash).
- EWT-13: lesson titles carry the suffix ("Beginner Examples | AyoKoding"); section page "Learning |
  AyoKoding"; id not-found title "Tidak ditemukan | AyoKoding".
- EWT-15: the completed mark is now `<span class="course-contents-mark">` with `margin-inline-start:
  0.5em`, small semibold muted styling (verified visible "Beginner Examples" row with 6 px separation).
- EWT-16: unset gross renders `value=""` (empty state); typing appends normally.
- EWT-19 (tooltip half): every sidebar link carries `title`; the remaining silent-clip half is R2-05 above.
- EWT-21: single-locale pages no longer offer a 404 destination: on `/id/tentang-ayokoding` the English
  item points to `/en`; on `/en/about-ayokoding` the Indonesian item points to `/id`.
- Mobile/tablet layout: 375 px and 768 px spot-checks (home, lesson, calculator, benchmark, id catalog,
  search, id path) show exactly one `h1` each and no horizontal document overflow; no page errors.
- Copy buttons: 57 on the Beginner lesson; clicking changes the label to "Copied" and writes the code
  text to the clipboard.
- Benchmark: invalid filter (`?vendor=nosuchvendor`) shows "invalid_filters: unsupported filter field.
  Reset the filters to continue." plus "Invalid values fall back to codec defaults."
- Search page: hostile `<script>` query is escaped in the reflected `value` attribute.

## Open gaps from the completeness critic (unchanged scope)

- Not enumerated: Firefox/WebKit rendering, real-device touch, YouTube/Mermaid/math shortcodes in a
  real lesson, every one of the 2,543 sitemap URLs in a browser (entry/local pages crawled over HTTP;
  434-link in-site crawl), zoom to 200 percent and `prefers-reduced-motion`, Windows high-contrast
  mode, and the full 182-course start-link click-through in a browser (HTTP status pass used instead).

## Totals

8 findings: 0 CRITICAL, 0 HIGH, 1 MEDIUM, 7 LOW. By class: (a) real defect 3 (R2-01, R2-02, R2-03);
(b) parity-with-old-app accepted difference 0; (c) suggestion 5 (R2-04, R2-05, R2-06, R2-07, R2-08).
Server on port 3811 stopped by explicit PID after the pass.
