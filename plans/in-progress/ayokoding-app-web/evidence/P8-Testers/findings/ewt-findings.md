# Exploratory test findings: ayokoding-web (new Go app)

Status: complete. Totals at the end.

## Session

- Charter: exploratory pass of the new `apps/ayokoding-web` app against the real corpus, both locales (en, id), at 375, 768
  and 1280 px, in a real browser (Playwright Chromium, headless).
- Build under test: `<worktree>` detached at origin/main `016948445`, binary built to `<scratchpad>/ewt/ayokoding-web`,
  run as `ayokoding-web --port 3811 --site-url http://<loopback>:3811` from `<worktree>` (real corpus: content and
  manifests of `apps/ayokoding-www`). Startup to first answered request took about 10 s.
- Sources used for expected results: `specs/apps/ayokoding/web/behaviours/**` (AYB-xxx scenarios),
  `plans/in-progress/ayokoding-app-web` (prd.md, tech-docs 005 decisions D25-D45), the preserved old behaviour in
  `specs/apps/ayokoding/www/**` and `apps/ayokoding-www/src/**` (read only), and the repo accessibility reference
  `.agents/skills/developing-frontend-ui/reference/accessibility.md`.
- State changes: only browser `localStorage` on the local origin (progress, theme, drawer width), in throwaway browser
  contexts. No production data, no repository file touched. Server stopped by explicit PID at the end.
- Not exercised: Firefox and WebKit (Chromium only); the YouTube embed (no external network in the sandbox); real
  touch devices; screen readers (announcements were checked through DOM live-region content only).
- Excluded as already known or accepted: P8-F1, P8-F2, P8-F3, P8-F4, P8-F5, P8-S1.
- Evidence: scripts in `<scratchpad>/ewt/scripts/`, screenshots in `<scratchpad>/ewt/shots/`.

## Findings index

| ID     | Severity | Summary                                                                                                     |
| ------ | -------- | ----------------------------------------------------------------------------------------------------------- |
| EWT-01 | HIGH     | "Start course" links to a 404 on 174 of 182 course landings                                                 |
| EWT-02 | HIGH     | Course page and path page disagree on a course's page count; "Done" never agrees, "7 of 6" appears          |
| EWT-03 | HIGH     | Search does not find either tool by its displayed name ("Cost of Living Calculator", "Tolok Ukur")          |
| EWT-04 | HIGH     | Calculator tab links drop every other input (geography, household, schooling, salary)                       |
| EWT-05 | HIGH     | Dark theme: unstyled buttons and two colour tokens fail WCAG AA contrast (Copy at 1.29:1)                   |
| EWT-06 | MEDIUM   | Phone navigation sheet has no dialog semantics, no focus move, no focus containment                         |
| EWT-07 | MEDIUM   | Language menu is `role=menu` with no arrow-key navigation and no focus move                                 |
| EWT-08 | MEDIUM   | Calculator radio segments lose focus after each change, so a second arrow press does nothing                |
| EWT-09 | MEDIUM   | Lesson context bar count and meter stay stale after marking or unmarking a page                             |
| EWT-10 | MEDIUM   | Indonesian course landings are empty shells ("0 dari 0 halaman", empty contents) and are in the sitemap     |
| EWT-11 | MEDIUM   | Sidebar category rows are unstyled: count glued to label, two-digit counts wrap digit by digit              |
| EWT-12 | MEDIUM   | Stored dark theme is applied by a deferred script, so first paint is light (flash)                          |
| EWT-13 | LOW      | Document titles lost the " \| AyoKoding" suffix; Indonesian not-found title is English                      |
| EWT-14 | LOW      | Indonesian not-found page has no explanatory sentence (English has one)                                     |
| EWT-15 | LOW      | Completed mark in the course contents list is glued to the link text and unstyled                           |
| EWT-16 | LOW      | Gross salary input is prefilled "0"; typing appends to it ("04500", or "45000" with the caret at the start) |
| EWT-17 | LOW      | A 20-digit gross salary shows the int64 maximum as the annual gross                                         |
| EWT-18 | LOW      | Breadcrumb labels are slug-derived ("Api design", "Just enough csharp") while the sidebar uses titles       |
| EWT-19 | LOW      | Deep sidebar labels are clipped with no scroll, no ellipsis, no tooltip                                     |
| EWT-20 | LOW      | Gap: no print styles (chrome, sidebar and theme toggle print; code block is cut)                            |
| EWT-21 | LOW      | Gap: language menu offers a destination that answers 404 for single-locale pages                            |
| EWT-22 | LOW      | Open question: course landings and paths are not searchable by name                                         |

## Findings

### EWT-01 HIGH: "Start course" opens a 404 on 174 of 182 courses

- Route/viewport/locale/theme/state: `/en/learn/courses/<course>`, all widths, en, light, no saved progress. With
  `?path=...` the same broken link keeps the path query.
- Steps:
  1. Open `/en/learn/courses/just-enough-python`.
  2. Activate "Start course" (mouse or keyboard).
- Actual: the browser goes to `/en/learn/courses/just-enough-python/learning/learning`, answering 404 "Not found". Same for
  `/en/learn/courses/sql-essentials`. A scripted pass over all 182 English course landings found the start link answers 404
  for 174 and 200 for 8 (the `capstone-*` courses, whose first lesson is `learning/capstone/overview`).
- Expected: "Start course opens the best first page"; for `sql-essentials` the page
  `/en/learn/courses/sql-essentials/learning/overview`, and the page is not inside a folder without an index. Source:
  preserved old behaviour, `specs/apps/ayokoding/www/behaviours/frontend/course-paths/course-landing-header.feature`
  (Scenario Outline "Start course opens the best first page", AYW-108, rows for `sql-essentials`,
  `capstone-data-pipeline`, `capstone-first-working-software`). prd.md "Full parity" and "serves every URL ... never 404".
- Observed cause (read only, not a source judgement): `apps/ayokoding-web/internal/web/learn_course.go:49` builds
  `/learning/` + `lessons[0].Slug`, and for these courses the first entry of `data-lessons` is the slug `learning`
  (the key of `learning/overview`), so the segment is doubled.
- Evidence: `<scratchpad>/ewt/scripts/t29.mjs` (click run), `<scratchpad>/ewt/start-links.txt` (182 rows),
  `<scratchpad>/ewt/shots/start-course-404.png`.
- Workaround for readers: the "Course contents" list links work.

### EWT-02 HIGH: course and path pages count a course's pages differently; "Done" disagrees, "7 of 6" appears

- Route/viewport/locale/theme/state: `/en/learn/courses/just-enough-python` and
  `/en/learn/paths/careers/immediately-effective/software-engineer`, 1280, en, light, seeded saved progress.
- Steps (placeholder data, browser console on the local origin):
  1. `localStorage.setItem('ayokoding-learn-progress-v1', JSON.stringify({version:1,completed:['just-enough-python/learning','just-enough-python/beginner','just-enough-python/intermediate','just-enough-python/advanced','just-enough-python/capstone/overview','just-enough-python/drilling'],lastPath:'',lastCourse:''}))`
     (these are exactly the six keys the course page lists in `data-lessons`).
  2. Open the course page: "Done", "6 of 6 pages done".
  3. Open the path page: the Just Enough Python row reads "In progress" and the start card reads "0 of 13 core courses
     done"; the path row carries `data-lessons="7"`.
  4. Add the key `just-enough-python/overview` (the course's own Overview page, which has a mark-complete button): the
     path row becomes "Done" and "1 of 13", but the course page now reads "7 of 6 pages done".
- Expected: "each course row reads 'In progress' or 'Done' from its completed lessons"; "Completion belongs to the course
  across its paths ... the course shows the same completed state". Source:
  `specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature` ("Completion belongs to the course
  across its paths", AYB-064 path landing scenarios). The code comment at
  `apps/ayokoding-web/internal/web/learn_path.go:122` says the path count is "the same count the course page shows";
  it is not (7 against 6).
- Evidence: `<scratchpad>/ewt/scripts/t33.mjs` and `t33b.mjs` output; `<scratchpad>/ewt/scripts/t11.mjs`.
- Effect: a reader who finishes every page the course shows never makes the path page agree; counts above 100 appear.

### EWT-03 HIGH: search does not find a tool by its displayed name

- Route/viewport/locale/theme/state: any page, search dialog or `/{locale}/search?q=`, en and id, all widths.
- Steps:
  1. Open `/en`, press Ctrl+K (or Cmd+K), type `cost of living`.
  2. Open `/id`, press Ctrl+K, type `kalkulator`, then `tolok ukur`.
- Actual: "No results found" (en, `cost of living`), "Tidak ada hasil" (id, both). `calculator`, `benchmark`, `AI Benchmark`
  and `Cost Calculator` do find the tools (index titles are English "Cost Calculator" and "AI Benchmark" in both locales;
  `/id/search?q=calculator` finds `/id/tools/cost-of-living-calculator`).
- Expected: "When a reader searches for the name of either interactive tool, the matching tool page appears as a result in
  the current locale". The names a reader sees are "Cost of Living Calculator" / "AI Model Benchmark" (en) and "Kalkulator
  Biaya Hidup" / "Tolok Ukur Model AI" (id). Sources: `specs/apps/ayokoding/web/behaviours/search/search.feature`
  ("Search includes both interactive tools"); preserved old behaviour in
  `apps/ayokoding-www/src/features/content/core/static-search-docs.ts` (the old index uses the same i18n strings the tools
  index shows and its comment names "tolok ukur" as a required match).
- Evidence: `<scratchpad>/ewt/scripts/t23.mjs`; `/htmx/search` results via `/{locale}/search?q=`.

### EWT-04 HIGH: calculator tab links drop all other inputs

- Route/viewport/locale/theme/state: `/en/tools/cost-of-living-calculator`, 1280, en, light.
- Steps:
  1. Open `/en/tools/cost-of-living-calculator?region=europe&country=de&adults=2&schoolkids=1&schooltype=private&area=rural`.
  2. Activate the "Savings" tab, then "Minimum role", then "Cost of living".
- Actual: each tab link is the bare `href="?tab=savings"` (also `?tab=min-role`, `?tab=cost`); the page loads with the URL
  `?tab=savings` and region, country, household, schooling and area are back to defaults.
- Expected: a tab change keeps the shared inputs (the old page keeps region, country, household, school type and area and
  clears only the city outside the Cost tab). Sources: preserved old behaviour,
  `apps/ayokoding-www/src/app/[locale]/tools/cost-of-living-calculator/calculator-content.tsx` (`handleTabChange` spreads
  `currentState`); `specs/apps/ayokoding/web/behaviours/tools/cost-of-living-calculator.feature` (AYB-052, "A calculator URL
  restores all supported input state").
- Evidence: `<scratchpad>/ewt/scripts/t18.mjs` (tab steps), href list via `curl` of the page.

### EWT-05 HIGH: dark theme contrast failures (WCAG 1.4.3 AA)

- Route/viewport/locale/theme/state: dark theme (toggle), 1280, en.
- Steps: set dark with the header toggle, then open
  (a) `/en/learn/courses/just-enough-python/learning/beginner`,
  (b) `/en/learn` ("Reset progress"),
  (c) `/en/tools/cost-of-living-calculator?tab=savings&gross=4000` (sort button, negative amounts),
  (d) `/en/tools/cost-of-living-calculator` ("tax-funded" badge),
  (e) `/en/search?q=python` (Search button).
- Actual (computed colours, text on effective background): code "Copy" buttons 1.29:1 (text oklch(0.87) on the default
  browser button face #efefef, unreadable); "Reset progress" 1.10:1; "Savings after essentials" sort button 1.10:1; search
  page "Search" button 1.10:1; "tax-funded" badge 2.27:1; negative amounts (`calc-negative`) 3.03:1. The buttons carry no
  site styling at all (browser default chrome). The same sweep in light theme found no text below AA on these pages.
- Expected: text and controls stay accessible in the chosen theme. Sources: `bilingual-shell.feature` (AYB-041, "theme text
  and controls remain accessible"); AGENTS.md "Accessibility First"; WCAG 2.2 SC 1.4.3 (4.5:1 normal text).
- Evidence: `<scratchpad>/ewt/scripts/t9.mjs`, `t25.mjs`; `<scratchpad>/ewt/shots/copy-dark.png`, `dark-en-d.png`.

### EWT-06 MEDIUM: phone navigation sheet is not a dialog and does not manage focus

- Route/viewport/locale/theme/state: `/en/learn/courses/just-enough-python/learning/beginner`, 375, en, light.
- Steps: focus "Open navigation menu", press Enter; then press Tab 40 times.
- Actual: the sheet opens but focus stays on the opener; the panel has no `role`, `aria-modal` or label; Tab moves through
  the page behind the overlay (outside the sheet for most stops). Escape closes it and focus returns to the opener (this
  part of AYB-039 passes).
- Expected: a modal panel has `aria-modal`, a label, a focus trap and focus restore. Sources:
  `.agents/skills/developing-frontend-ui/reference/accessibility.md` "Dialog / Modal" table (focus trap Always, aria-modal
  Always); preserved old behaviour (the old drawer is a `Sheet`, `apps/ayokoding-www/src/features/app-shell/shell/mobile-nav.tsx`);
  AYB-039 and AYB-069. The search dialog in the same app does set `role=dialog aria-modal=true` and traps Tab.
- Evidence: `<scratchpad>/ewt/scripts/t21.mjs`, `<scratchpad>/ewt/shots/mnav-375.png`.

### EWT-07 MEDIUM: language menu has `role=menu` but no menu keyboard model

- Route/viewport/locale/theme/state: `/en/browse?x=1`, 1280, en.
- Steps: focus the language button, press Enter, then ArrowDown, then Tab.
- Actual: the menu opens (`aria-expanded=true`) with focus still on the trigger; ArrowDown does nothing; Tab walks the two
  items as ordinary links. Escape closes and restores focus (works).
- Expected: Up/Down navigate, Enter selects; focus enters the menu. Source: `accessibility.md` "Menu / Dropdown" table
  (`Arrow key nav: Always`); old behaviour is a Radix `DropdownMenu`
  (`apps/ayokoding-www/src/features/i18n/shell/language-switcher.tsx`); AYB-068.
- Evidence: `<scratchpad>/ewt/scripts/t32.mjs`.

### EWT-08 MEDIUM: calculator radio segments lose focus after a change

- Route/viewport/locale/theme/state: `/en/tools/cost-of-living-calculator`, 1280, en.
- Steps: focus the checked "Area" option (City center), press ArrowRight, then ArrowLeft.
- Actual: the first press selects Rural and the URL gains `?area=rural`; focus moves to `<body>` (the fragment is replaced),
  so the second press does nothing. Selects keep focus (checked with `adults`), only the radios lose it.
- Expected: "A segmented control moves its selection with the arrow keys" and keyboard use continues from the control.
  Source: `cost-of-living-calculator.feature` scenario of that name; keyboard-only charter item.
- Evidence: `<scratchpad>/ewt/scripts/t19.mjs`.

### EWT-09 MEDIUM: lesson context bar count stays stale after toggling completion

- Route/viewport/locale/theme/state: `/en/learn/courses/just-enough-python/learning/beginner`, 375 and 1280, en, no saved progress.
- Steps: scroll to the page navigation, press "Mark as not complete"/"Mark as complete" and read "0 of 6 pages done" at the top.
- Actual: after marking complete the button reads "Mark as not complete" (`aria-pressed=true`, record saved) but the top
  count still reads "0 of 6 pages done" with a 0% meter; it becomes "1 of 6" only after a reload. After undo the count
  still reads "1 of 6". The same stale count shows with storage blocked.
- Expected: after undo "the course completed-page count decreases by one"; completion "remains available for the current
  visit". Source: `browser-progress.feature` ("A completion control can undo a completed page", "Blocked storage keeps
  progress for the current visit", AYB-043, AYB-046).
- Evidence: `<scratchpad>/ewt/scripts/t10.mjs`, `t11.mjs`, `<scratchpad>/ewt/shots/progress-after.png`.

### EWT-10 MEDIUM: Indonesian course landings are empty shells (open question on intent)

- Route/viewport/locale/theme/state: `/id/learn/courses/just-enough-python`, 1280, id.
- Steps: open the page; also see `/sitemap.xml` (it lists `/id/learn/courses/<course>` for the courses).
- Actual: title, English description, "Belum dimulai", "0 dari 0 halaman selesai", a "Isi kursus" heading with nothing under
  it, no "Start course"; the lessons answer 404 in id (`/id/learn/courses/just-enough-python/overview` is 404).
  `/id/learn/courses` lists these courses.
- Expected: not settled by a scenario. prd.md says locale coverage is "the content that actually exists in each locale; it
  does not mean inventing Indonesian counterparts for English-only courses", and the old-site inventory
  (`apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json`) holds no `/id/learn/courses/*` URL. Record as a defect
  against prd.md unless the owner confirms the shells are intended; if intended, a scenario is missing (see proposal below).
- Evidence: `<scratchpad>/ewt/shots/p-_id_learn_courses_just-enough-python.png`.
- Scenario proposal (for the owner to confirm, not written into the specs):

  ```gherkin
  Scenario: A course with no pages in the locale is not offered as a course landing
    Given a course has no published pages in the Indonesian locale
    When a reader opens that course in the Indonesian locale
    Then the reader is shown the localized not-found page or the English course
    And the Indonesian sitemap does not list the course
  ```

### EWT-11 MEDIUM: sidebar category rows are unstyled; counts wrap

- Route/viewport/locale/theme/state: `/en/learn/courses/just-enough-python/learning/beginner`, 768 and 1280, en, light and dark.
- Steps: open the page and look at the "Courses" group in the sidebar.
- Actual: "Tools and practices11" (no gap), and "Programming languages 16" wraps so that "1" and "6" sit on two lines
  (the count `<span>` is 15 px wide and 48 px tall). Category labels render in the body text colour with no chevron, not
  as the old small uppercase semibold row with a right-aligned count.
- Expected: the old group header is a flex row with chevron, label and right-aligned tabular count
  (`apps/ayokoding-www/src/features/navigation/shell/course-category-groups.tsx`, line with `ml-auto tabular-nums`).
  Source: preserved old behaviour; AYB-047 sidebar scenarios.
- Evidence: `<scratchpad>/ewt/shots/sidebar-zoom.png`, `<scratchpad>/ewt/scripts/t2.mjs`.

### EWT-12 MEDIUM: stored dark theme is not applied before first paint

- Route/viewport/locale/theme/state: any page, 1280, en, dark stored (`localStorage.theme = dark`).
- Steps: load `/en/tools/ai-benchmark` while `/assets/js/progress.js` is slow (route-delayed by 1.5 s), read the theme at
  first contentful paint.
- Actual: at first contentful paint `data-theme` is undefined and the body background is the light colour; the theme is set
  by the deferred `progress.js`, which also leaves cards mid-transition (0.15 s background transition) when it runs.
  With the script instant, first paint was already dark (so the flash grows with script latency).
- Expected: "A selected theme survives a reload ... the page uses the dark theme". Source: AYB-041,
  `bilingual-shell.feature`; the old app (`next-themes` `ThemeProvider`, `apps/ayokoding-www/src/app/[locale]/layout.tsx`)
  sets the theme with a blocking script before paint.
- Evidence: `<scratchpad>/ewt/scripts/t26.mjs`, `<scratchpad>/ewt/shots/fouc-early.png`.

### EWT-13 LOW: titles lack the " | AyoKoding" suffix

- Steps: open any lesson, e.g. `/en/learn/courses/api-design/learning/beginner`; read `document.title`.
- Actual: "Beginner Examples"; dozens of pages are titled just "Overview"; the id not-found page title is the English "Not found".
- Expected: the old title template is `%s | AyoKoding` (`apps/ayokoding-www/src/app/[locale]/layout.tsx`, `template`).
  Source: preserved old behaviour; no scenario protects it (gap). Locale of the title: AYB-014.

### EWT-14 LOW: Indonesian not-found page has only a heading

- Steps: open `/id/nope`.
- Actual: heading "Tidak ditemukan" and two links, no explanatory sentence; `/en/nope` shows "The page you are looking for does
  not exist or has been moved." Both answer 404 with `Cache-Control: no-store`. The heading is an `h2` and the page has no `h1`
  (the old page also used an `h2`).
- Expected: "the reader sees a localized not-found page with usable navigation". Source: AYB-031,
  `content-rendering-http.feature`.
- Evidence: `curl` of `/id/nope` and `/en/nope`.

### EWT-15 LOW: completed mark is glued to the link and unstyled

- Steps: complete "Beginner Examples" (see EWT-09), open `/en/learn/courses/just-enough-python` at 375.
- Actual: the contents row reads "Beginner ExamplesCompleted" (no space, plain text, no icon).
- Expected: "the contents link of the completed page carries a completed mark". Source: AYB-043 (the mark exists; its
  presentation is not specified, so only a readability observation).
- Evidence: `<scratchpad>/ewt/shots/course-after-progress.png`.

### EWT-16 LOW: gross salary input is prefilled with 0

- Steps: open `/en/tools/cost-of-living-calculator?tab=savings`, click the "Gross monthly salary" field and type `4500`.
- Actual: the field starts as `0`; a click at the field end gives `04500`; focusing with the caret at the start (script focus)
  gives `45000`, ten times the intended figure; the change fires on blur or Enter only.
- Expected: unset salary is the empty state ("0 = unset (empty state)" in the old `url-state.ts`). Source:
  `cost-of-living-calculator.feature` ("Invalid calculator input shows a recovered value or a message, never a misleading
  estimate"), and usability.
- Evidence: `<scratchpad>/ewt/scripts/t20.mjs`.

### EWT-17 LOW: very large salary shows the int64 maximum

- Steps: open `/en/tools/cost-of-living-calculator?tab=savings&gross=99999999999999999999`.
- Actual: the input shows `1e+20` and "Annual gross: 9,223,372,036,854,775,807 USD" (12 times the input is about 1.2e21; the
  figure is the saturated 64-bit maximum). Table rows are produced from it.
- Expected: no misleading finite estimate from invalid arithmetic. Source: `cost-of-living-calculator.feature` (AYB-052).
  Negative, NaN, 1e999 and blank inputs all recover to the empty state correctly.
- Evidence: `<scratchpad>/ewt/scripts/t15.mjs`, `t16.mjs`.

### EWT-18 LOW: breadcrumb labels are derived from the slug

- Steps: open `/en/learn/courses/api-design/learning/beginner` (also `just-enough-csharp`, id `cliftonstrengths`).
- Actual: crumbs read "Api design", "Just enough csharp", "Cliftonstrengths" while the sidebar and the page use "API Design",
  "Just Enough C#". The breadcrumb element markup itself is P8-F5 (excluded).
- Expected: ancestors named like the pages they link. Source: AYB-047 "Breadcrumbs link to the section and course
  ancestors"; the old label derivation was not verified, so treat as an open question.
- Evidence: `curl` of the three pages.

### EWT-19 LOW: deep sidebar labels are clipped silently

- Steps: open the Beginner Examples lesson at 768 or 1280; read the active "Beginner Examples" link in the 250 px sidebar.
- Actual: the text is cut at the sidebar edge ("Beginner Example"); `nav` has `overflow-x: clip`, no scrollbar, no ellipsis,
  no `title`; the resize separator can be dragged to widen.
- Expected: old scenario "Scroll the sidebar horizontally when a label overflows ... the label is not clipped or
  wrapped" (`specs/apps/ayokoding/www/behaviours/frontend/navigation/resizable-sidebar.feature` lines 22-26; the old tree also
  set a `title`). D44 keeps `overflow-x: clip`, and the owner accepted that the old sidebar overflow is not copied for
  page height only, so label recovery is undecided.
- Evidence: `<scratchpad>/ewt/scripts/t3.mjs`, `<scratchpad>/ewt/shots/sidebar-zoom.png`.

### EWT-20 LOW (gap): no print styles

- Steps: emulate print media on a lesson, the course page, the benchmark and the calculator.
- Actual: no `@media print` rules in the site stylesheet; the printed lesson carries the header, search box, theme toggle,
  the full sidebar tree and, at A4, a code line cut at the right edge. The old app has no print classes either.
- Expected: no source. Scenario proposal:

  ```gherkin
  Scenario: A printed lesson shows the article without site chrome
    Given a reader opens a lesson
    When the reader prints the page
    Then the header, sidebar, outline rail and footer controls are hidden
    And a fenced code block wraps instead of being cut
  ```

- Evidence: `<scratchpad>/ewt/scripts/t24.mjs`, PDFs in `<scratchpad>/ewt/shots/print-*.pdf`.

### EWT-21 LOW (gap): the language menu can lead to a 404

- Steps: open `/id/tentang-ayokoding` or `/en/about-ayokoding` and choose the other language.
- Actual: the menu rewrites only the locale prefix, so `/en/tentang-ayokoding`, `/en/belajar/perkenalan` and
  `/id/about-ayokoding` answer 404. This is the old behaviour (the old `buildLocaleSwitchHref` also swaps the segment).
- Expected: AYB-040 only requires keeping an available translated destination. Scenario proposal:

  ```gherkin
  Scenario: Switching language on a page without a translation lands on a usable page
    Given a reader is on a page that exists in only one locale
    When the reader chooses the other language
    Then the reader reaches the other locale's closest existing page or its home
    And the reader is not shown a not-found page
  ```

### EWT-22 LOW (open question): courses and paths cannot be found by name

- Steps: search `Just Enough Python` (en).
- Actual: the top 20 results are unrelated "Overview" pages that mention Python; the course landing and path pages are not
  in the index (index covers the content tree and the two tools).
- Expected: not specified; search.feature protects only lessons and tools. Question for the owner; no defect claimed.

## Checked and found conforming (no finding)

- Locale landing, skip link (focus moves to `main`), theme toggle persistence across reload (AYB-041), last-updated
  date per browser time zone and UTC instant (AYB-062, AYB-063, tested with UTC, Pacific/Kiritimati, Pacific/Pago_Pago,
  Asia/Jakarta), search shortcut, focus into the input, ArrowDown/ArrowUp, Escape returns focus, result count live region
  ("20 results", "Tidak ada hasil"), result click opens the page and closes the dialog, whitespace query clears results,
  no-match messages (en and id), reflective probe `<script>` is escaped.
- Progress: complete, reload, undo, blocked storage notice, four corrupt records replaced by a valid version 1 record,
  cross-tab update on the course landing, reset confirmation text in Indonesian and key cleared, no progress request sent.
- Benchmark: filter fragments update the URL, back/forward and reload restore, reset, invalid values fall back, empty
  state ("No model matches these filters" with a way back), per-benchmark ranking.
- Calculator: region/country notice "Region updated automatically to match the selected country.", school-type disabled with
  hint, sort toggle reverses with `aria-sort`, invalid numeric inputs recover without NaN or Infinity text.
- Layout: a 110-page sample (both locales, all page kinds) at 375, 768 and 1280 showed no horizontal document overflow,
  exactly one `h1` per page, no console errors and no broken images (the only failed request was the sandbox-blocked
  YouTube embed). A link crawl over 238 pages and 1,766 internal links found no 404 (308 only, from legacy links in authored
  content, all ending in 200).
- Also seen and not reported because the old app has the same text: English `aria-label="Switch language"`, "Page navigation"
  and "~121 courses" on Indonesian pages.

## Open gaps from the completeness critic

- Not enumerated: Firefox and WebKit rendering, real-device touch, the YouTube and Mermaid/math shortcodes in a real lesson,
  every one of the 2,725 sitemap URLs in a browser (a 110-page sample and an HTTP link crawl stand in), zoom to 200 percent
  and `prefers-reduced-motion`, and Windows high-contrast mode.

## Totals

22 findings: 0 CRITICAL, 5 HIGH, 7 MEDIUM, 10 LOW (of the LOW rows, EWT-20 and EWT-21 are specification gaps with scenario
proposals and EWT-22 is an open question).
