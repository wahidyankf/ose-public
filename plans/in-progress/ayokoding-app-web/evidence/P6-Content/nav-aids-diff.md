# Sidebar and table of contents: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.

The harness has no class of its own for the sidebar or the table of contents. Both are regions inside the lesson,
section, and plain-page classes. This file reports those three classes at the sidebar and TOC stage
(`nav-aids-report.md`). It does not isolate the sidebar or the TOC, so it is not a separate proof of either.

## Stage values

| Class         | RED (`red-baseline-report.md`) | Sidebar and TOC (`nav-aids-report.md`) | Regions RED to stage |
| ------------- | -----------------------------: | -------------------------------------: | -------------------: |
| lesson        |                          0.318 |                                  0.352 |         4872 to 4090 |
| section index |                          0.367 |                                  0.240 |         2200 to 2062 |
| plain content |                          0.243 |                                  0.136 |       26320 to 27672 |

The lesson class rose in ratio at the sidebar and TOC stage, and its regions fell. The section and plain classes both
fell in ratio. The plain-page regions rose; the cause is not diagnosed here.

## What the sidebar and TOC change in the new app

- The sidebar is a tree of the locale's top-level sections, with the path to the current page open. Its builder is
  `sidebarFor`, `sidebarTree`, and `sidebarLevel` in `apps/ayokoding-web/internal/web/sidebar.go`, proved by
  `sidebar_test.go` (RED `evidence/P6-Content/c3-red-unit-sidebar.raw.txt`, GREEN `c3-green-unit-sidebar.raw.txt`).
- The sidebar hides below 768 pixels. The rule `[data-sidebar-nav] { display: none }` is in `site.css`, matching the old
  app's `hidden md:block` in `features/navigation/shell/sidebar.tsx`. An earlier attempt without this rule raised the
  lesson ratio, and the rule was added after that run.
- The TOC is `aside.toc-rail` in `lesson.html`, shown from the 80rem breakpoint, with the old app's `w-[200px] xl` width
  (`course-page-content.tsx`).

## Limits

- Whole-page capture. The sidebar and TOC regions are not reported separately.
- The sidebar's resize handle and its persistence in `progress.ts` are not compared by this harness. See P6C-10.

## Residual rows

P6C-05 (section 375), P6C-10 (sidebar resize and JS behaviour not compared), P6C-11 (default width 240 changed to 250).
In `evidence/P6-Harness/design-parity-exceptions.md`, all pending.
