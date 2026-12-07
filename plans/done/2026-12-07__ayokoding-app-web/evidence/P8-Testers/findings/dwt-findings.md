# DWT findings: ayokoding-web (new) against ayokoding-www (old)

Status: complete (partial matrix, see Coverage).

Charter: design fidelity, `swe-web-tester` `design` charter. Judge: the old site's preserved appearance (the design).
Environment: new = Go binary built from `<worktree>` HEAD 016948445, port 3813, real corpus. Old = `next dev` from
`<worktree>/apps/ayokoding-www`, port 3814 (same dev-server start loop as the harness; port 3101 was not used because
another process held 3811 and I avoided the harness ports). Browser: Playwright Chromium (playwright-core from the
worktree, Chromium 149 headless), deviceScaleFactor 1, reduced motion, theme written to `localStorage.theme`, `nextjs-portal`
hidden on old, exactly as `design-parity.ts` does. Observed 2026-12-05.
Evidence root: `<scratchpad>/dwt/evidence` (all screenshot paths below are relative to it). Tooling: `<scratchpad>/dwt/tools`.
Raw sweep numbers: `<scratchpad>/dwt/sweep-results.json` (204 cells, pixel ratios match the P7 Gate report within
about 0.005, heights identical: no regression against the recorded baseline).

## Why this pass finds things the harness reported as closed

The harness bar (D32) is "page height within 1 percent, same landmarks and headings, pixel ratio not above a stale RED".
A pixel ratio up to 0.15 to 0.40 passes. None of the rows below is a recorded exception: the P6 exceptions file and
owner tables do not mention them. Where a finding sits near a broad accepted row it is flagged "near P6S-06" and the
caller decides.

## Accepted differences not re-reported

D46a (+5.7 percent height, course landing, section index, lesson, 768 and 1280), D46b (search), D44 sidebar horizontal
overflow, UTC last-updated (D25), Home/Courses nav labels (P6S-01), no About link in the English footer (P6S-04), two-state
theme toggle (P6S-05), theme default, sidebar resize handle (P6C-10), 250 px sidebar width (P6C-11), D33/D38 calculator
`nav` in place of nested `main`, not-found Indonesian copy (P6P-03), tier consensus rule (P6P-06). The page-height
differences of +0.1 to +0.9 percent are inside the closed D32 bar.

## Findings

Severity scale: Blocker / Critical / Major / Minor / Trivial (finding anatomy of the design-fidelity skill). Priority is
proposed. Reproducibility is Always unless stated. Locale: the defect is the same in en and id (shared templates) unless
noted. Viewport and theme as given.

### DWT-001 Major: code blocks have no syntax highlighting and render in semibold

- Route: `/en/learn/legacy/information-security/tools/gobuster/beginner` (any page with fenced code, e.g.
  `/en/learn/legacy/software-engineering/platforms/web/tools/rust-axum/by-example/beginner`); 1280, light and dark; en.
- Source departed from: old page (token-coloured code: command, flags, strings, comments, keywords in distinct colours,
  regular weight); the plan's own design in `tech-docs/002-architecture-and-content.md` ("syntax highlighting uses
  goldmark's highlighting extension ... and the current accessible light/dark palette").
- Steps: open the route on both sites at 1280 light; screenshot the third `main pre`.
- Expected: coloured tokens, `font-weight` 400 (old computed 400).
- Actual: single colour text, computed `font-weight` 600 (new), no token spans (`<pre data-language="bash"><code>` plain text).
- Evidence: `code-gobuster_sbs.png`, `code-gobuster-dark_sbs.png`, `code-python-dark_sbs.png` (Rust, dark).
- Type: Typography / Colour. Fix locus: highlighter wiring in markdown render, `pre`/`code` weight in `site.css`.
- Priority: High (every code lesson).

### DWT-002 Major: sidebar tree overlaps the footer and runs past the document end

- Route: `/en/learn/courses/accounting-foundations` (also section index and lesson); 1280 and 768, light and dark.
- Source: old page (the tree sits inside the viewport-height sticky aside, so the footer is never covered). D46a accepted
  the +5.7 percent height only; it records no text overlap.
- Steps: open at 1280x800, scroll to the bottom, screenshot the viewport.
- Expected (old): footer visible and unobstructed below the content.
- Actual (new): the 24-item Accounting course list is drawn over the footer: "Browse all" link and the copyright line
  are overprinted by tree rows ("Fixed Assets and Deprec..." over "(c) 2026 AyoKoding"); the tree continues to the viewport bottom.
- Evidence: `scrollend-course-1280-light_sbs.png` (viewport after scroll), `course-landing-1280-dark.png` (full page, dark).
- Type: Alignment / z-order. Fix locus: `[data-sidebar-nav] nav { overflow-y: visible }` (D44) with the sticky aside.
- Priority: High (obscured footer links on the main reading pages).

### DWT-003 Major: sidebar category rows are unstyled (no uppercase label, no chevron, counts jammed)

- Route: any content page with a sidebar, for example `/en/learn/courses` and the lesson above; 1280 and 768; all themes.
- Source: old sidebar (small uppercase tracked semibold muted category labels with a left chevron; every expandable row has
  a chevron button). Overflow clipping (accepted) is not what differs here.
- Steps: open the route, look at the Courses subtree.
- Expected: `TOOLS AND PRACTICES` style label with a `>` chevron, 14 px.
- Actual: 16 px dark body text (`Tools and practices11`: the count has no gap), wrapping to two lines
  ("Programming / languages 6"), no chevron anywhere in the tree (the `<summary>` marker is hidden and nothing replaces it),
  so expandable and collapsed state is not visible. Tree rows are also 32 px apart against the old 34 px (the old `space-y-0.5`;
  computed `li` margin-bottom 2 px vs 0).
- Evidence: `sidebar-detail-1280_sbs.png` (2x zoom), `catalog-1280-light-top.png`, `lesson-top-1280-light.png`.
- Near P6S-06 (accepted: "sidebar ... differ"), but that row records the reason "closed in P6C-04 to P6C-08", none of
  which covers category styling or chevrons.
- Type: Typography / Consistency. Fix locus: `summary` styling and count span in `site.css` `[data-sidebar-nav]`.
- Priority: Medium.

### DWT-004 Major: prose link style leaks into chrome links (blue underlined breadcrumbs, card title, lesson nav buttons)

- Route: `/en/learn/courses/accounting-foundations/drilling/overview`, `/en/learn/legacy/...`; 1280 and 375; all themes.
- Source: old page (breadcrumb muted, weight 400, no underline; progress-card title plain foreground; previous and
  next buttons plain text). New CSS comment itself says the trail should be muted: `nav[data-breadcrumbs]` sets `--ayk-muted-fg`.
- Cause measured: `article.article-body a { color: var(--ayk-primary); text-decoration: underline; font-weight: 500 }`
  beats the chrome rules (matched rules listed by `tools/dbg.mjs`).
- Actual computed: breadcrumb links `rgb(37, 99, 235)`, `underline`, weight 500; progress card "Accounting Foundations"
  link blue underlined; "Previous: Overview" and "Mark complete & continue" / "Back to the course" labels underlined.
- Evidence: `lesson-top-1280-light_sbs.png`, `lesson-bottomnav-1280_sbs.png`, `rich-gobuster-1280-light_sbs.png`.
- Type: Colour / Consistency. Priority: High. The previous button also lacks the old left-arrow icon and uses a 6 px
  radius where the old uses 12 px (same evidence).

### DWT-005 Major: course-count badges lose their per-tier colour and uppercase pill form

- Route: `/en` and `/id` (path cards); 375, 768, 1280; light and dark.
- Source: old landing: full-width tinted pill per tier (green, teal, teal, amber), uppercase, tracked, e.g. "~121 COURSES".
- Actual: small neutral grey pill, lowercase "~121 courses", same colour for every tier.
- Evidence: `landing-1280-light.png`, `landing-id-375-dark.png`.
- Type: Colour / Mockup fidelity. Priority: Medium. Note: harness landing ratio 0.07 to 0.15 hides this under "closed".

### DWT-006 Major: calculator controls and table do not match the old look

Route `/en/tools/cost-of-living-calculator` (and `?tab=savings`, `?tab=min-role`; the id page is the same); 1280, 768,
375; light and dark. Source: old page. The following were observed together; they have one owner (the tool's templates and
`site.css`), so one finding with sub-items:

1. Active tab is a blue filled pill with white text in the old; new shows a white (light) or dark (dark) pill with plain text.
   Inactive tab hover and focus also differ (focus ring below).
2. Region, Country, City, Adults, children selects are native `<select>` with UA arrow and heavier text; old has a custom
   chevron, lighter text. Same raw-control symptom on AI benchmark (DWT-007).
3. "School type" segmented control: old shows both options greyed and unselected ("add school-age children to choose");
   new pre-selects "Public" (pale blue) while the same hint says it is disabled.
4. A plain-text "Reset" control sits beside Area in the new page at the default state; the old page has none there.
5. Healthcare badge: old filled amber / green pills with bold text ("mandatory payroll insurance", "tax-funded"); new outlined
   pills without fill and with lighter weight.
6. Results table: old no outer frame, 14 px regular header on the page background; new has a rounded border, tinted header
   band, 12 px bold header, and, on the savings tab, a boxed outlined
   sort button instead of the old inline icon.
7. Mobile cards (375): old city card header is a solid blue band with underlined city and country links and a white
   badge; new header is the dark surface colour with a yellow-outlined badge (dark and light).
8. Salary field is 16 px with a lighter border in the new page (old 14 px, 12 px radius, focus ring).

- Evidence: `calc-1280-light-top.png`, `calc-savings-1280-light_sbs.png`, `calc-375-dark.png`.
- Pixel ratios 0.17 to 0.40 on these pages were accepted by the harness as "at or below RED" (P6P-08 to P6P-12, P6G-02).
- Type: Component states / Colour / Typography. Priority: High (primary tool page).

### DWT-007 Major: AI benchmark form controls, labels, tier visuals and disabled state differ

- Route: `/en/tools/ai-benchmark`; 1280 (also 375, 768); light.
- Source: old page.
- Differences: (a) field labels are centred over their selects in the new page ("Frontier model", "Substitute harness",
  "Harness", "Tier", "Score basis"); old labels are left-aligned; (b) native selects with UA arrow (see DWT-006 item 2);
  (c) "Reset filters" is rendered as an active button when no filter is set; the old button is visibly disabled (muted
  text, pale background) in that state; (d) the Ultra tier bar is saturated magenta in the new page, soft violet in the
  old; the coloured dot before the tier name ("Ultra") is missing; (e) tier card left accent is thicker; (f) "Limited
  access" chip has a solid dark border in the new page, a dashed muted one in the old.
- Evidence: `bench-1280-light-top.png`.
- Type: Colour / Alignment / Component state. Priority: Medium.

### DWT-008 Major: legacy pages show a progress card with "Page 0 of 0 / 0 of 0 pages done"

- Route: `/en/learn/legacy/information-security/tools/gobuster/beginner` (any `/learn/legacy/...` page); 1280; en.
- Source: old legacy page renders no progress card above the title (harness class "legacy page" compares only
  landmarks, headings and pixels).
- Actual: a bordered card titled with a blue underlined link "legacy", text "Page 0 of 0 . 0 of 0 pages done" and an
  empty bar; pushes the title down by about 108 px.
- Evidence: `rich-gobuster-1280-light_sbs.png`.
- Type: Mockup fidelity. Priority: Medium. (The content is meaningless on a page that is not a course lesson.)

### DWT-009 Minor: focus indicators differ from the old site (shape and shared token)

- Route: header, cards, buttons, selects, calculator tabs; 1280; light (en).
- Source: old computed focus: links use the browser default (`outline auto 1px rgb(0, 95, 204)`, offset 1 px);
  buttons, selects and inputs use the shadcn ring (`box-shadow ... 0 0 0 3px rgba(37, 99, 235, 0.5)` plus a primary border,
  no outline). New: every control uses `outline: 2px solid rgb(37, 99, 235)` offset 2 px; path cards use a 2 px box-shadow ring.
- Expected: old appearance (the new indicator is a consistent and arguably better 2 px ring, so this is a fidelity
  note, not an accessibility fail).
- Evidence: computed-style capture `<scratchpad>/dwt/states.json` (keys `focus` per element).
- Type: Component state. Priority: Low.

### DWT-010 Minor: hover states differ on header nav links and path/explore cards

- Route: `/en`; 1280; light.
- Source: old nav link hover changes colour only (`text-decoration: none`); new underlines the link on hover
  (`text-decoration-line: underline`). New cards/links on hover take the accent fill (computed `oklch(0.95 0.04 30)` on
  the card box) where the old card keeps its fill (box unchanged; the shadow is the only cue).
- Evidence: `<scratchpad>/dwt/states.json` (hover blocks for "nav link 1", "path card", "explore card").
- Type: Component state. Priority: Low. Re-check by a person with a pointer; the card hover was not screenshotted.

### DWT-011 Minor: landing "Explore" cards: description baseline differs between the two cards

- Route: `/en` 1280 light. Old aligns both card descriptions to the title (one-line "Rants" description sits at the same
  y as the two-line "Learn" description); new centres it, 9 px lower.
- Evidence: `landing-1280-light.png`. Type: Alignment. Priority: Low.

### DWT-012 Minor: course catalog card titles wrap earlier with tighter leading

- Route: `/en/learn/courses`; 1280; "Build Automation and Task Runners" is one line in the old, two lines at about 16 px
  line height in the new, which makes the card tops ragged against neighbours.
- Evidence: `catalog-1280-light-top.png`. Type: Typography. Priority: Low.

### DWT-013 Minor: progress card loses the status icon

- Route: `/en/learn/courses/accounting-foundations`; 1280 dark. Old "Not started" has a leading circle icon; new has
  none (the path progress rows on `/en/learn` keep the icon, so the course card is the outlier).
- Evidence: `course-landing-1280-dark.png`. Type: Consistency. Priority: Low.

### DWT-014 Minor: Mermaid diagrams render about 1.7 times larger than in the old page

- Route: `/en/learn/legacy/information-security/tools/gobuster/beginner`; 1280. Old diagram is rendered at natural
  width with 12 px node text; new fills the column with about 17 px text.
- Evidence: `mermaid-gobuster_sbs.png`. Type: Responsive / Typography. Priority: Low.

## Checked and matching (no finding)

Landing hero, type scale and card layout (except DWT-005/011); header and footer geometry and colours; theme toggle
placement; browse page; tools index; paths hub, path category, arc, path landing; plain content pages; markdown tables
(old and new identical: `table-gobuster_sbs.png`); not-found page; Indonesian copy on landing; dark theme colours of
shared chrome; `html[lang]` matches the locale on all sampled routes; no horizontal scroll at 375 in any of the 204 cells.

## Open questions and notes

- `/id/learn` (and `/id/learn/courses...`) return 404 on the old site and 200 on the new one: the old Indonesian site
  has no learn tree. Not a visual finding; the harness inventory covers only the real Indonesian routes (belajar, browse, tools).
  Recorded as an open question for the owner (intentional alias or leak).
- The old dev server rewrote `apps/ayokoding-www/next-env.d.ts`; I restored it with `git checkout -- <file>` after stopping
  both servers (same as the P7 Gate). `.serena/project.yml` and `apps/ayokoding-www/AGENTS.md` were not touched.
- Port 3811 was held by a process that is not mine; I used 3814 for the old app and left that process alone.

## Coverage (what ran, what did not)

- Ran: 17 routes x 2 locales x 3 widths (375, 768, 1280) x 2 themes = 204 paired full-page captures with pixel diff;
  computed-style sweep of the lesson page (typography, colour, spacing, radii) old against new; hover and focus computed
  states for 20 controls (light); element captures of code, table, mermaid; scrolled viewport capture; mobile 375 views of
  the landing and calculator. Browser integration: Playwright Chromium via playwright-core.
- Not covered (open gaps): Firefox and WebKit; hover and focus screenshots (computed values only); search dialog and
  locale/mobile sheet interiors (accepted rows, harness covers them); KaTeX math rendering (no `.katex` found on the
  sampled pages); the Indonesian calculator and benchmark were swept but only the English views were inspected by eye;
  dark-mode inspection of DWT-006 items 1 to 6 and DWT-007 by eye (computed colours indicate the same causes); the
  light-theme 375 views of calculator cards; print styles; 320 and 1440 widths.

## Totals

14 findings: 0 Blocker, 0 Critical, 8 Major (DWT-001 to 008), 6 Minor (DWT-009 to 014), 0 Trivial.
