# C1 start: P6-Content

- Worktree: `worktrees/ayokoding-app-web` (the one worktree this plan declares). Branch `ayokoding-web-p6-content`,
  created from `origin/main` at `c3ec261bc` (`docs(plans): record P6-Shell delivery and reconcile older unit records (#810)`).
- Main commits since the last unit (P6-Shell, merged at `d259cad85`, PR #809): read in full with
  `/usr/bin/git show --stat c3ec261bc`. The only commit changes `plans/in-progress/ayokoding-app-web/delivery.md` and
  adds `evidence/P6-Shell/c6-post-merge.txt`. `/usr/bin/git diff --stat d259cad85 c3ec261bc -- apps specs libs repo-governance`
  is empty, so no app, spec, library, or rule changed since P6-Shell.
- Reconciled with the ledger: the Delivery Branch Inventory had one `planned` row for
  `ayokoding-web-p6-content`, `-p6-learn`, `-p6-pages`. This unit appends its own row for `ayokoding-web-p6-content`
  (mode `delivery`, lifecycle `active`), and the planned row now names only `-p6-learn` and `-p6-pages`. The C6 step
  records the PR and head SHA and changes the state to `delivered`.
- Old app at start: `/usr/bin/git status --short -- apps/ayokoding-www` is empty. Harness runs make the old dev
  server rewrite `apps/ayokoding-www/next-env.d.ts` and create `apps/ayokoding-www/AGENTS.md`. Both are reverted after
  each run, and the status is checked again at the end of each run.
- Pre-existing change not made by this unit: `.serena/project.yml` shows as modified in the worktree. It is left
  untouched and never staged.
- Harness baseline: the RED run is taken on the current `HEAD` (no P6-Content change yet), at tolerance 1, the
  measured noise floor (`evidence/P6-Harness/noise-floor.md`). The P6-Shell RED baseline was taken before its
  changes, so it is not the same state as this unit's RED.

## Regions and sources

The unit's regions are the lesson, section index, plain page, sidebar, table of contents, breadcrumbs, previous and
next links, and search dialog. The old sources, read by name:

- Breadcrumb: `apps/ayokoding-www/src/features/navigation/shell/breadcrumb.tsx` (`ol` of `li` items, separated by
  `ChevronRight`, `aria-current="page"` on the last crumb, mobile collapse above three crumbs).
- Previous and next: `apps/ayokoding-www/src/features/navigation/shell/prev-next.tsx` (`nav` "Page navigation",
  `mt-12 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:justify-between`).
- Table of contents: `apps/ayokoding-www/src/features/navigation/shell/toc.tsx` (`nav` "Table of contents", a sticky
  `aside` `w-[200px]` shown only at `xl`, placed in `features/course-paths/shell/course-page-content.tsx`).
- Sidebar: `apps/ayokoding-www/src/features/navigation/shell/sidebar.tsx` and `sidebar-tree.tsx`, placed by
  `app/[locale]/(content)/layout.tsx` inside `resizable-sidebar.tsx` (an `aside` hidden below `md`, sticky from `md`).
- Article wrapper: `course-page-content.tsx` (`article` with `min-w-0 flex-1 px-6 py-8 lg:px-8`).
- Search dialog: `apps/ayokoding-www/src/features/search/shell/search-dialog.tsx` (a `CommandDialog` with results as
  `CommandItem` rows and `CommandEmpty` when there are no results).

The new templates are `apps/ayokoding-web/internal/web/templates/lesson.html`, `section.html`, and `layout.html`
(the search dialog and sheet), with stylesheet rules in `apps/ayokoding-web/internal/web/assets/css/site.css`.

## Harness limit found at C1

The design-parity harness captures whole pages (`tests/e2e/design/design-parity.spec.ts`). It has no capture for the
search dialog in its open, results, or empty state. The plan's search-dialog box asks for those three states, so the
harness cannot show them. This is recorded as a decision in `c2-gherkin.md`, not worked around by a new capture.
