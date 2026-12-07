# UWT Findings — Round 2 (ayokoding-web, en + id)

- Surface: `web` at local dev origin, port 3812, real corpus.
- Locales swept: `en`, `id`. Viewports: desktop 1280x800, mobile 375x812 (touch).
- Charter: navigation, search, language switcher, mobile 375px, keyboard, focus, progress/resume states.
- Method: spec-blind first-use walk (no specs, source, designs, or other lenses read; run docs consulted for port only), Nielsen heuristics + cognitive walkthrough + four mandatory systematic probes, keyboard-only pass, screenshots at 375px reviewed as pixels.
- Severities use the Nielsen 0-4 scale. Class: **(a)** real defect / **(b)** candidate parity-or-content decision for the owner to confirm / **(c)** suggestion.
- No tracked file was modified; probes ran from `/tmp` with the worktree's installed Playwright + Chromium.

## Verdicts that held (no finding)

Skip link first in tab order, focuses visibly, and moves focus to `#main`. Every stop shows a visible focus indicator. Search dialog traps focus, `Esc` closes it, focus returns to the trigger; `Ctrl+K`/`Cmd+K` opens it; all result links are Tab-reachable; results are correctly locale-scoped (`/en` results all `/en/...`, `/id` all `/id/...`). Locale menu opens/closes with keyboard, `Esc` returns focus, arrow key reaches items. Progress persists across reload (`ayokoding-learn-progress-v1`), lesson toggle flips to "Mark as not complete" with `aria-pressed`, "Mark complete & continue" names the next lesson, path pages count "0 of 24 core courses done" / "Not started", and "Reset progress" clears storage (behind a confirm). No page-level horizontal overflow at either viewport; no unnamed buttons/links/images site-wide; no console errors except the expected 404 resource line.

## Class (a) — real defects (12)

### UWT-01 — Language switcher lands on 404 for localized slugs (sev 3)

Heuristic: error prevention / help users recognize and recover from errors. On `/en/rants/2023/07/balancing-...` the switcher offers `/id/rants/2023/07/...`, which 404s (the Indonesian article lives at `/id/celoteh/2023/07/menyeimbangkan-...`). Reverse direction is symmetric: from the `/id/celoteh/...` page the switcher offers `/en/celoteh/...`, which 404s (verified `/en` localized slugs 404). A newcomer switching language mid-article hits a dead end with no bridge to the translation.

### UWT-02 — No "Continue learning" resume on `/id/learn` despite stored progress (sev 3)

Heuristic: recognition rather than recall / consistency. With identical stored progress, `/en/learn` shows "Continue learning → Continue: Actor-Model Concurrency" but `/id/learn` shows only "Mulai belajar" and jumps straight to path cards. Indonesian users must remember and re-find their course.

### UWT-03 — Mobile nav sheet exposes a "Drawer width: Default / Wide" control (sev 2)

Heuristic: aesthetic and minimalist design / match with the real world. The phone sheet opens with a drawer-width chooser ("Widen the drawer to read long path or course titles in full") that reads as builder tooling, and initial focus lands on it instead of the close button or first menu item. Observed at 375px, screenshot-verified.

### UWT-04 — Path-card count pills bleed past card edges at 375px (sev 2)

Heuristic: aesthetic and minimalist design. On the mobile home and `/id` home, pills such as "~121 COURSES" / "~26 COURSES" overflow their cards on the right (screenshot-verified). Desktop 1280px is unaffected.

### UWT-05 — 404 pages have no heading (sev 1)

Heuristic: recognition / accessibility of error state. Both `/en/nope-zzz` ("Not Found") and `/id/nope-zzz` ("Tidak ditemukan") render zero `h1` elements; heading-navigation users get no landmark for the error. A "Go Home" link exists, which is good.

### UWT-06 — Lesson page repeats its title as H1 immediately followed by an identical H2 (sev 1)

Heuristic: aesthetic and minimalist design. `/en/learn/courses/actor-model-concurrency/learning/beginner` exposes `H1:Beginner Actor Model` then `H2:Beginner Actor Model` back-to-back; screen-reader users hear the title twice with no new information.

### UWT-07 — "No results found" announced twice in the search dialog (sev 1)

Heuristic: error prevention / minimalist design. Query `zzzqqqxxy` in the dialog renders the no-results message twice in the same region, which double-announces for screen readers.

### UWT-08 — Same page served from two URLs with self-canonicals (sev 2)

Heuristic: consistency / URL naturalness. `/id/learn` and `/id/belajar` both return 200 with their own canonicals (same for the browse pair pattern). Bookmarks, history, and per-URL progress/scroll state split across duplicates.

### UWT-09 — Slug localization is inconsistent across sections (sev 2)

Heuristic: consistency and standards. `/id` localizes some sections (`/id/belajar`, `/id/celoteh`, `/id/tentang-ayokoding`, `/id/konten-video`) but keeps English for others (`/id/learn`, `/id/browse` both 200 while `/id/jelajahi`, `/id/rants`, `/id/about-ayokoding` 404). A newcomer cannot predict which language a URL will be in.

### UWT-10 — `/id` path cards render in English inside Indonesian UI (sev 3)

Heuristic: match between system and the real world. On `/id` home and `/id/learn`, card titles ("Fundamentally Strong Software Engineer"), descriptions ("For engineers who want strong fundamentals..."), and pills ("~121 COURSES") stay English while chrome reads "Mulai →", "Pilih jalur", "Belum dimulai", "0 dari 24 kursus inti selesai". Screenshot-verified.

### UWT-11 — Calculator wide-table scroll region is not keyboard-focusable (sev 2)

Heuristic: flexibility and efficiency of use. The cost table overflows into a `div` with `overflow-x: auto` and `tabindex="-1"` and no label, so keyboard users cannot focus it to scroll with arrow keys; only tabbing into a cut-off cell link scrolls it incidentally.

### UWT-12 — Empty search page says "No results found" with no next step (sev 1)

Heuristic: help users recognize, diagnose, and recover from errors. `/en/search` with no query shows the same dead-end message as a failed query — no prompt to type, no popular links, no example queries.

## Class (b) — candidate parity-or-content decisions for the owner (4)

- **B-1.** Theme toggle names the current state ("Light" while light, "Dark" while dark) rather than the action. Internally consistent; confirm it matches the old app before renaming.
- **B-2.** Search trigger advertises `⌘K` to all platforms; `Ctrl+K` works on Linux/Windows but the glyph is Mac-only. Confirm against the old app's hint.
- **B-3.** `/` does not focus search (only `Ctrl/⌘+K` does). Consistent everywhere observed; confirm intended.
- **B-4.** "Reset progress" confirms through a native blocking `confirm()` ("Reset all learning progress in this browser?"). Functional and safe, but unstyled and blocks the tab; confirm this matches the old app's pattern before replacing with an inline confirm.

## Class (c) — suggestions (5)

- **C-1.** Home shows four identical "Start →" links (one per path card); give each an accessible name with its path (e.g. `aria-label="Start: Fundamentally Strong Software Engineer"`).
- **C-2.** Mobile header icon buttons are 36px targets; consider 44px for comfortable touch.
- **C-3.** `hreflang` alternates point at locale roots (`/id`) even where a translated URL exists; point at the translation so switchers/crawlers follow the mapping UWT-01 needs anyway.
- **C-4.** Consider collapsing the duplicate `/id/learn` route to `/id/belajar` (or vice versa) with a redirect, closing UWT-08 and half of UWT-09 together.
- **C-5.** Keep the collapsed mobile breadcrumb ("Home › … › Learning") — it worked well; apply the same collapsing to long sidebar lists.

## Suggested acceptance sketches (Gherkin, spec-blind)

```gherkin
Scenario: Switching locale on a localized-slug article keeps the article
  Given I am reading the English rant at its canonical URL
  When I choose "Bahasa Indonesia" in the language menu
  Then I land on the Indonesian translation (status 200), not a 404

Scenario: Indonesian learn page resumes stored progress
  Given stored progress with lastCourse "actor-model-concurrency"
  When I open "/id/learn"
  Then I see a continue affordance naming "Actor-Model Concurrency"

Scenario: Phone sheet opens on content, not tooling
  Given a 375px viewport on any page
  When I open the navigation menu
  Then initial focus is the close control or first menu item
  And no drawer-width control is exposed
```

## Completeness critic — open gaps

Mobile-tablet band (768px) was not swept; Calculator "Savings" and "Minimum role" tabs were viewed but their result states were not exercised with real inputs; benchmark filter/sort controls were counted (14) but not walked; the toggle-off path ("Mark as not complete") was observed as a control but its state change was not re-verified after click; no-JS rendering was not tested (a `last-updated` note in run docs says dates degrade without JS, unverified by this pass).

Totals: **(a) 12 real defects, (b) 4 owner-confirmations, (c) 5 suggestions.**
