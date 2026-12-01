# C1 start: P6-Learn

- Worktree: `worktrees/ayokoding-app-web` (the one worktree this plan declares). Branch `ayokoding-web-p6-learn`,
  based on `origin/main` at `02ca04046` (`feat(ayokoding-web): show the last-updated date in the reader's time zone (#813)`).
  The first commit on the branch, `25fb32ceb`, records the P6C-13 merge in `delivery.md` only.
- Main commits since the last Phase 6 unit (P6-Content, merged at `ff79c1eda`, PR #811): `f893cec9e` (plan records) and
  `02ca04046` (P6C-13, PR #813). `/usr/bin/git diff --stat ff79c1eda 02ca04046 -- apps specs libs repo-governance` changes
  only the lesson and section last-updated line, its shared template block, its Gherkin scenario, and its tests. No Learn
  template, catalog, path, or course-landing code changed on main since P6-Content, so the RED below is the state this
  unit starts from.
- Reconciled with the ledger: the Delivery Branch Inventory had one `planned` row for `ayokoding-web-p6-learn` and
  `ayokoding-web-p6-pages`. This unit appends its own row for `ayokoding-web-p6-learn` (mode `delivery`, lifecycle
  `active`) and the planned row now names only `ayokoding-web-p6-pages`. The C6 step is left to the owner: no push and no PR
  are made by this unit, so the row records the local commits only.
- Pre-existing working-tree changes not made by this unit: `.serena/project.yml` is modified and
  `apps/ayokoding-www/AGENTS.md` is untracked. Neither is staged or committed. `apps/ayokoding-www` is not modified by
  this unit. Harness runs make the old dev server rewrite `apps/ayokoding-www/next-env.d.ts`; it is restored with
  `git checkout` after each run, and the status of `apps/ayokoding-www` is checked at the end of each run.
- Harness: the RED run is `ayokoding-web-fe-e2e:test:e2e:design-parity` with `DESIGN_PARITY_MODE=baseline` and
  `DESIGN_PARITY_TOLERANCE=1` (the measured noise floor, `evidence/P6-Harness/noise-floor.md`), on the current `HEAD`, before
  any P6-Learn change. It ran under HIPPO (`--class ephemeral --resource-tier heavy`) with no other job running.

## RED result

`red-baseline-run.raw.txt`: 145 passed, EXIT=0. `red-baseline-report.md`: 144 rows, all with a differing region, 106 with
page heights that differ. The seven Learn classes have 42 rows (English samples only, as `page-classes.md` samples them):
one sample route per class, at 375, 768, and 1280 pixels, in light and dark. `red-learn-rows.md` holds those rows.

| Class          | Sample route                                                     | Mean ratio | Max ratio |
| -------------- | ---------------------------------------------------------------- | ---------: | --------: |
| Learn home     | `/en/learn`                                                      |      0.788 |     0.852 |
| course catalog | `/en/learn/courses`                                              |      0.415 |     0.707 |
| course landing | `/en/learn/courses/accounting-foundations`                       |      0.451 |     0.563 |
| paths hub      | `/en/learn/paths`                                                |      0.721 |     0.817 |
| path category  | `/en/learn/paths/careers`                                        |      0.609 |     0.685 |
| arc landing    | `/en/learn/paths/careers/fundamentally-strong`                   |      0.351 |     0.395 |
| path landing   | `/en/learn/paths/careers/fundamentally-strong/software-engineer` |      0.626 |     0.933 |

Heights at RED (old against new, 375 pixels): Learn home 3657 against 800; course catalog 32817 against 32522; course
landing 1315 against 1060; paths hub 3056 against 1086; path category 2087 against 800; arc landing 1113 against 800; path
landing 6316 against 6865. The new Learn templates are plain markup (`learn.html`, `catalog.html`, `course.html`,
`path.html`) with no card, sidebar, or hue layout, so the structure differs in every row (`landmarks`, `headings`, and
`focus` counts in `red-baseline-report.md`).

## Source reading (old app, by name)

- Learn home: `apps/ayokoding-www/src/features/learning-progress/shell/learn-home.tsx` (intro, `ContinueLearningCard`,
  career arc groups, skill paths, the catalog link, the reset footer, the legacy prompt) and
  `continue-learning-card.tsx` (start mode: a `mt-6 h-44 sm:h-32` box with the start text and the choose-path link).
- Catalog: `apps/ayokoding-www/src/features/course-paths/shell/course-catalog.tsx` (title, count summary, jump links,
  category sections with counts and blurbs, a three-column card grid).
- Course landing: `course-header.tsx` and `course-page-content.tsx` (article with breadcrumb, h1, course header with
  meta row and Start button, prerequisites, path badges, "Course contents" heading, body, previous and next, the table of
  contents from 1280 pixels), placed by `[...slug]/page.tsx` under the content layout.
- Paths hub, path category, arc, and path: `[...slug]/page.tsx` (`renderPathsRoute`), `category-landing.tsx`,
  `arc-landing.tsx`, `path-landing.tsx` (hue bar, h1, description, assumed courses, roadmap), and `learn-path-card.tsx`
  (title, description, goal line, phase and hour line, progress, "View path").

The new app's course, path, and catalog data come from `internal/coursepaths` (`LoadFS`, `FakeStore`), which carries titles,
descriptions, format, effort, category, and phases. The old pages also read hours, arc and category labels, path hues, and
per-course progress from the content index. Each GREEN step records which of those values the new app can supply and which
stay residual.
