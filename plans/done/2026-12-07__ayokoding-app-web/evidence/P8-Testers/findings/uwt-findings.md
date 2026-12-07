# UWT findings: ayokoding-web (spec-blind usability pass)

Status: complete. Lens: spec-blind (only the app README run instructions were read; no specs, plans, tests or source).
Surface: web, served origin http://<loopback>:3812, real corpus, binary built from `<worktree>` (detached at origin/main 016948445).
Browser: Playwright Chromium via playwright-core (1280x800 desktop, 375x812 mobile), plus curl for status/redirect checks.
Locales: en, id. Synthetic identity: none (no accounts; progress is browser localStorage).
Evidence: screenshots under `<scratchpad>/uwt/evidence/`.
Scale: Nielsen 0-4 (4 catastrophe, 3 major, 2 minor, 1 cosmetic).

## Frozen tasks and outcomes

| Task                                            | Outcome                                                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1 Find a beginner course, read its first lesson | Partial. Every "Start" route 404s; first lesson reachable only through the contents list (UWT-001, 022) |
| 2 Search a topic in each locale                 | en works but is badly ordered; id returns almost nothing for course topics (UWT-002, 003, 020)          |
| 3 Mark progress, resume later                   | Marking works; counts/markers inconsistent; no resume route (UWT-008..011)                              |
| 4 Switch language and theme                     | Works; switcher links to 404s; OS dark preference ignored (UWT-004, 019)                                |
| 5 Benchmark and calculator tools                | Usable; jargon and commit-on-blur issues (UWT-007, 016, 017)                                            |
| 6 Recover from a wrong URL                      | 404 page clear but minimal; trailing-slash and parent URLs behave well (UWT-021)                        |
| 7 Tasks 1-3 at 375px and keyboard only          | No horizontal overflow at 375; search button unnamed; keyboard skip link defeated (UWT-005, 006, 015)   |

Went well: no horizontal scroll at 375px on any page tried; locale switch keeps the same path when a translation exists;
theme persists across pages and locales; calculator "School type" shows an explanatory hint while disabled
("add school-age children to choose"); "OOP" is glossed under the calculator table; unknown paths return real 404s;
trailing slashes redirect (308) to the clean URL; visible focus outlines on header controls; Escape closes the mobile
drawer and returns focus to its opener; code blocks scroll inside themselves on mobile.

## Findings

### UWT-001 (Severity 4) "Start course" leads to a 404 on 174 of 182 courses

- Principle: Heuristic 9 (recover from errors) and Heuristic 5 (error prevention); cognitive walkthrough Q3/Q4 fail on the primary call to action.
- Area: every course landing page; path pages' "Start: <course>" lead into the same button.
- Persona/task: first-time learner, task 1.
- Environment: desktop 1280, en, Chromium.
- Steps: 1) open `/en/learn/courses/just-enough-python`. 2) click the blue "Start course". 3) page shows "Page Not Found" at `/en/learn/courses/just-enough-python/learning/learning`.
- Sweep: of the 182 course landing pages, 174 have a Start link that returns 404 (for example `.../browser-automation-with-cdp/learning/learning`, `.../capstone-forge-ready/learning/overview`). Only the 8 capstone courses' Start links return 200.
- Expected: the primary button opens the first lesson (the contents list shows it exists at `/learning/overview`).
- Actual: 404 with only "Go Home" / "Courses" recovery.
- Reproducibility: Always. Evidence: `evidence/lesson1-en-1280.png` equivalent (404 page), `evidence/404-en-1280.png`.
- Suggested clarification: point Start at the first listed lesson.

### UWT-002 (Severity 3) Search results are ordered by URL, not relevance, and capped at 20 with no sign of more

- Principle: Heuristic 7 (efficiency), Heuristic 2; information scent; first-click.
- Steps (en): 1) press Ctrl+K or click Search. 2) type `just enough python`. 3) first hits are `Overview` pages of `advanced-algorithms`, `advanced-networking` ... the course itself is not on the first page. Same for `version control` (course "Version Control & Git" absent from the first 12 hits), `git` (first hit "Self-Managed Kubernetes and GitOps Capstone"), `python`, `docker`.
- Also: rows are titled only "Overview" / "Beginner Examples" / "Advanced Examples"; the course name is only in a small breadcrumb line. Exactly 20 results show, with no "more results" cue; `/en/search?q=` pages show 25 links without a count.
- Expected: title/course-name matches first; result titles carry the course name.
- Reproducibility: Always. Evidence: `evidence/search-en-python-1280.png`.

### UWT-003 (Severity 3) Indonesian course pages are dead ends

- Principle: Heuristic 4 (consistency), Heuristic 9, WCAG 3.1.2 (language of parts).
- Steps: 1) switch to Bahasa Indonesia. 2) Kursus → "Just Enough Python" (`/id/learn/courses/just-enough-python`). 3) The page says "0 dari 0 halaman selesai", the "Isi kursus" (contents) heading is empty, there is no Start button, and `/id/learn/courses/just-enough-python/learning/overview` is a 404.
- The 182-course catalog, course titles/descriptions, path cards ("~121 courses") and badges stay in English under an Indonesian UI with `lang="id"` and no `lang="en"` marking.
- Expected: either a notice "this course is English only" with a link to the English page, or no empty shell.
- Reproducibility: Always. Evidence: `evidence/course-id-1280.png`.

### UWT-004 (Severity 3) Language switcher offers destinations that do not exist

- Principle: Heuristic 5 (error prevention), Heuristic 3.
- Steps: 1) open `/en/rants` or any lesson, for example `/en/learn/courses/just-enough-python/learning/overview`. 2) open "Switch language" and choose Bahasa Indonesia. 3) lands on a 404 (`/id/rants`, `/id/learn/.../overview`).
- Expected: the item is disabled/annotated, or falls back to the locale landing page.
- Reproducibility: Always.

### UWT-005 (Severity 3) Mobile search button has no accessible name

- Principle: WCAG 4.1.2 Name, Role, Value; WCAG 2.5.3 where the visible label is hidden.
- Steps: 1) 375px wide. 2) inspect header: accessibility tree shows `button` with no name between "AyoKoding" and "Switch language" (the "Search..." label is `display:none` at this width and the icon is `aria-hidden`).
- Expected: `aria-label` "Search".
- Reproducibility: Always (all pages at 375px; both locales).

### UWT-006 (Severity 3) Keyboard skip link is defeated; the sidebar sits inside `<main>` with doubled tab stops

- Principle: WCAG 2.4.1 Bypass Blocks, 2.4.3 Focus Order; Heuristic 7.
- Steps (keyboard only): 1) open a lesson. 2) Tab once ("Skip to content"), Enter; focus lands on `<main>`. 3) Tab: focus enters the sidebar tree (Learn, Paths, Courses, 14 categories, 16 language courses, ...). 60 Tab presses later focus is still in the sidebar; "Mark as complete" was not reached. Without the skip link, the first stop in main is reached after 8 tabs and the lesson text after the whole tree.
- Each tree row has two stops (a `summary` and a link) for the same destination.
- Expected: skip target is the article; tree is outside `<main>` or collapsed; one stop per item.
- Reproducibility: Always (desktop).

### UWT-007 (Severity 3) Filter changes drop keyboard focus to the page body

- Principle: WCAG 2.4.3 Focus Order, 3.2.2 On Input; Heuristic 1.
- Steps: 1) `/en/tools/ai-benchmark`. 2) Tab to "Tier", change it with the keyboard. 3) the results swap in; `document.activeElement` is `BODY`. The user must tab from the top of the page again. The "N of 109 models shown" count is not announced either (not in a live region).
- Reproducibility: Always. Same swap pattern on the calculator filters.

### UWT-008 (Severity 3) Progress shows different counts and markers for the same course

- Principle: Heuristic 4 (consistency), Heuristic 1.
- Steps: 1) open `/en/learn/courses/just-enough-python/learning/overview`, click "Mark complete & continue". 2) on Beginner Examples click "Mark complete & continue". 3) open the course landing page: header says "2 of 6 pages done" but only "Beginner Examples" carries "Completed"; "Overview" (just marked) shows no marker.
- Expected: one marker per completed page and a count that matches.
- Reproducibility: Always. Evidence: `evidence/landing-progress-en-1280.png`.

### UWT-009 (Severity 2) The on-page progress count does not update after marking

- Principle: Heuristic 1 (visibility of system status).
- Steps: 1) open a lesson showing "0 of 6 pages done". 2) click "Mark as complete". Button changes to "Mark as not complete" and a screen-reader status updates, but the visible count and bar stay "0 of 6" until the next page load.
- Reproducibility: Always.

### UWT-010 (Severity 3) No way to resume

- Principle: Heuristic 6 (recognition over recall), Heuristic 7; walkthrough Q2.
- Steps: 1) complete two pages of a course (stored in localStorage). 2) return to `/en`, `/en/learn`, the course landing page. 3) the call to action still reads "Start course" (and 404s, see UWT-001); no "Continue" or "Resume" appears anywhere; stored `lastCourse`/`lastPath` remain empty strings.
- Expected: "Continue: <next page>" on the course landing page and home/learn.
- Reproducibility: Always.

### UWT-011 (Severity 2) "Completed" marker is unstyled text glued to the link

- Principle: Heuristic 8 and Heuristic 4; WCAG 1.4.1 (state as plain adjacent text only).
- Steps: complete a page, open course landing: contents row reads "Beginner ExamplesCompleted" (no space, no icon, no colour). The lesson sidebar shows no completion state at all.
- Reproducibility: Always. Evidence: `evidence/landing-progress-en-1280.png`.

### UWT-012 (Severity 2) Sidebar collides with the footer and its category rows wrap badly

- Principle: Heuristic 8 (aesthetic), WCAG 1.4.10 and 1.4.12 (content must not overlap).
- Steps: 1280x800, open a lesson, scroll to the bottom. The sidebar tree text and guide lines draw over the footer links and the copyright line. At the top of the sidebar, "Programming languages 16" wraps into "Programming / languages" with the count split ("1" over "6"), and counts are glued to titles ("Tools and practices11"). Long entries are cut ("Beginner Example", "Intermediate Exam").
- Reproducibility: Always (both themes). Evidence: `evidence/lesson-bottom-en-1280.png`, `evidence/lesson-overview-en-1280.png`.

### UWT-013 (Severity 2) Page titles do not identify the page

- Principle: WCAG 2.4.2 Page Titled; Heuristic 1; URL/information scent.
- Observed `<title>`: every lesson uses only its own name ("Overview" for every course's overview, "Beginner Examples", ...), no course or site name; home is "AyoKoding" in both locales; calculator title is "Cost Calculator" while the heading is "Cost of Living Calculator"; Indonesian pages keep English titles ("Courses", "Learn", "Cost Calculator", "Not found").
- Effect: browser tabs, history and bookmarks are indistinguishable.
- Reproducibility: Always.

### UWT-014 (Severity 2) Lesson navigation contradicts itself

- Principle: Heuristic 4 (internal consistency), Heuristic 2.
- Steps: open `/en/learn/courses/just-enough-python/learning/overview`. In the text row at the end: "← Previous: Capstone · Forge-Ready · Next: Beginner Examples →". In the button bar directly below: "Previous: Just Enough Python" (the course landing). Two different "previous" targets one inch apart. The breadcrumb reads "Just enough python" (lower-case) while the card above says "Just Enough Python".
- Reproducibility: Always. Evidence: `evidence/lesson-bottom-en-1280.png`.

### UWT-015 (Severity 2) Top navigation differs between desktop and mobile and hides Tools

- Principle: Heuristic 4 (consistency), Heuristic 6, responsive content/function parity.
- Observed: desktop header: "Home | Courses" only; no Tools link (Tools are reachable only from the home teaser and the footer). 375px drawer: "Learn | Tools" then a second "Learn" entry (different destination: `/en/browse` vs `/en/learn`); the "Learn" chevron on the home page expands to nothing; on a lesson page the drawer has no course tree, so lesson-to-lesson movement on a phone depends on the bottom Previous/Next buttons. The drawer starts with a "Drawer width" control (Default/Wide) above the menu items.
- Target size: header controls are 36x36 px at 375 (meets WCAG 2.5.8 minimum; below the 44 px comfort size).
- Reproducibility: Always. Evidence: `evidence/nav-open-en-375px.png`.

### UWT-016 (Severity 2) Jargon without a gloss in the tools (probe B and D)

- Principle: Heuristic 2 (match with the real world); WCAG 3.3.2 Labels or Instructions.
- Benchmark: "tier" values "ultra / planning / execution / fast / insufficient"; "Score basis: Consensus tiers, DeepSWE, Terminal-Bench, SWE-Atlas, FrontierCode-AA"; "Substitute harness"; "blended price $10.00" (no definition); prices shown as "$4.00 / $20.00 per 1M tokens" without saying which number is input and which is output. Tier names stay English in the Indonesian page.
- Calculator: "Healthcare scheme", "Relocation (sunk)", "Liquidity reserve", "Essentials" have no inline explanation (only "OOP" is glossed); 14-column table scrolls sideways with no pinned first column.
- Reproducibility: Always. Evidence: `evidence/benchmark-en-1280.png`, `evidence/calc-en-1280.png`.

### UWT-017 (Severity 2) Calculator salary field acts only on blur or Enter and accepts absurd values

- Principle: Heuristic 1; Heuristic 5.
- Steps: 1) `/en/tools/cost-of-living-calculator?tab=savings`. 2) type `5000` and wait: nothing changes, hint still reads "Enter your gross monthly salary...". 3) Tab or press Enter: the table appears. Typing `99999999999999999` gives rows such as "AED 367,255,499,651,107,328" with no warning. Negative values are caught by the browser tooltip only.
- Reproducibility: Always.

### UWT-018 (Severity 2) Language menu is declared `role="menu"` but has no menu keyboard behaviour

- Principle: WCAG 4.1.2 / ARIA menu pattern; Heuristic 4 (external consistency).
- Steps: focus "Switch language", Enter (opens); focus stays on the trigger; ArrowDown does nothing; Tab then reaches items. Escape closes and keeps focus on the trigger (good).
- Reproducibility: Always.

### UWT-019 (Severity 2) First visit ignores the operating-system dark preference

- Principle: Heuristic 4 (platform convention); WCAG 1.4 adaptable-presentation expectations.
- Steps: open `/en` in a browser set to `prefers-color-scheme: dark`: page is light, toggle "pressed=false". The choice persists afterwards (good).
- Reproducibility: Always.

### UWT-020 (Severity 2) Enter in the search box does nothing unless a result was arrowed to

- Principle: Heuristic 4 (search convention), Heuristic 7.
- Steps: Ctrl+K, type `git`, wait for results, press Enter without ArrowDown: dialog stays, page unchanged. (ArrowDown then Enter works.)
- Also: Indonesian `python`, `basis data`, `kalkulator` find nothing even though the id site has a "Kalkulator Biaya Hidup" page (indexed under its English name); the no-results text gives no hint to try the other language. English `pyton` gets no suggestion.
- Reproducibility: Always.

### UWT-021 (Severity 1) 404 page offers only "Go Home" and "Courses"

- Principle: Heuristic 9, Heuristic 3.
- Steps: open `/en/learn/courses/just-enough-pyhton`. Page says "Page Not Found / The page you are looking for does not exist or has been moved." with no search box, no echo of the bad URL, no nearest parent link. The Indonesian 404 heading is "Tidak ditemukan" but the `<title>` stays "Not found".
- Good: trailing-slash and uppercase locale (`/EN`) redirect cleanly; parent URLs `/learning` resolve.
- Reproducibility: Always. Evidence: `evidence/404-en-1280.png`.

### UWT-022 (Severity 2) A beginner cannot tell which course to start with

- Principle: Heuristic 6, Heuristic 2; first-click and information scent.
- Steps: 1) Courses (`/en/learn/courses`): 182 courses in 14 categories, listed alphabetically inside each category, no level filter and no "start here" cue. Badges read "LANGUAGE PRIMER", "CODE BY EXAMPLE", "CONCEPT WALKTHROUGH", "CAPSTONE PROJECT" with no explanation; "Just Enough Python" lists its prerequisite as "Just Enough Nvim" and "Pass 0 forge capstone". 2) The home path cards ("Fundamentally Strong", "Immediately Effective" ...) name a style, not a level.
- Positive: the lesson itself states "Assumed knowledge ... No prior Python is required".
- Reproducibility: Always.

### UWT-023 (Severity 1) Repeated, ambiguous "Overview" entries and duplicated contents

- Principle: Heuristic 8 (minimalism), Heuristic 2.
- Observed: a course contents list shows three links called "Overview" at three depths; the same tree appears in the sidebar and again in "Course contents".
- Reproducibility: Always.

## Completeness critic

Covered: all 7 tasks in en; tasks 1-3 and 5 touched in id; 1280 and 375 widths; keyboard pass for header, locale menu, theme toggle, search, lesson and benchmark; URL naturalness; probes A (school-type hint is a good example), B, C, D.
Open gaps (not covered): 768 tablet and 320 reflow widths; 1440; screen-reader pass with a real reader; zoom to 200% and text spacing; Firefox/WebKit; `prefers-reduced-motion`; colour-contrast measurement with a tool; the id locale for tasks 6 and 7; print styles; slow-network behaviour (no JavaScript fallback was not in scope, already fixed per the brief).

## Totals

23 findings: severity 4 = 1, severity 3 = 8, severity 2 = 12, severity 1 = 2. Server process started by this pass (explicit PID) was stopped.
