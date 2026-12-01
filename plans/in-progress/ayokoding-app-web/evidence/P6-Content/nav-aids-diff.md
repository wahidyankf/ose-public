# Sidebar and table of contents: design-parity diff

Harness: `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1`.

The harness has no class of its own for the sidebar or the table of contents. Both are regions inside the lesson,
section, and plain-page classes. This file reports those classes on the committed head and the sidebar changes made in
this round. It does not isolate the sidebar or the TOC, so it is not a separate proof of either.

## Stage values

| Class         | RED (`red-baseline-report.md`) | Sidebar and TOC (`nav-aids-report.md`) | Head3, committed head 643a53bac (`head3-report.md`) | Regions RED to head3 |
| ------------- | -----------------------------: | -------------------------------------: | --------------------------------------------------: | -------------------: |
| lesson        |                          0.318 |                                  0.352 |                                               0.380 |         4872 to 4213 |
| section index |                          0.367 |                                  0.240 |                                               0.236 |         2200 to 1569 |
| plain content |                          0.243 |                                  0.136 |                                               0.083 |        26320 to 3351 |

## What the sidebar change in this round does

- The courses section (`learn/courses`) groups its courses by category, in the old taxonomy order, as the old app's
  `CourseCategoryGroups` does. A group shows its label and its course count. A group lists its courses only while it
  holds the current page; the other groups stay closed. Proved by `sidebar_test.go`:
  `TestSidebarGroupsCoursesByCategory`, `TestSidebarCoursesWithoutACategoryFallIntoOtherCourses`, and the updated
  `TestSidebarOpensTheAncestorsOfTheCurrentPage` (RED `fix-sidebar-red.raw.txt`, a build failure before the grouping
  existed; GREEN `fix-sidebar-green.raw.txt`, EXIT=0 for the web package).
- Labels are the old `courseCategory*` strings in en and id, copied by name from `translations.ts` (`courseCategory*`
  keys), and "Other courses" or "Kursus lainnya" for a course with no known category.
- Measured before the grouping: the new sidebar listed 191 links against the old 33, because every course was listed flat
  under Courses. The old sidebar groups them, and its overflow extends the old document height to 1530px at 768 and
  1280 (see `lesson-diff.md`, cause 3). The new rail is clipped inside its box, so the new document is shorter.

## What the sidebar and TOC change in the new app

- The sidebar is a tree of the locale's top-level sections, with the path to the current page open. Its builder is
  `sidebarFor`, `sidebarTree`, `sidebarLevel`, and `courseGroups` in `apps/ayokoding-web/internal/web/sidebar.go`.
- The sidebar hides below 768 pixels. The rule `[data-sidebar-nav] { display: none }` is in `site.css`, matching the old
  app's `hidden md:block` in `features/navigation/shell/sidebar.tsx`.
- The TOC is `aside.toc-rail` in `lesson.html`, shown from the 80rem breakpoint, with the old app's `w-[200px] xl` width
  (`course-page-content.tsx`). Its left edge is at x 1080 at 1280, as in the old app.

## Limits

- Whole-page capture. The sidebar and TOC regions are not reported separately.
- The sidebar's resize handle and its persistence in `progress.ts` are not compared by this harness. See P6C-10.

## Residual rows

P6C-10 (sidebar resize and JS behaviour not compared), P6C-11 (default width 240 changed to 250). In
`evidence/P6-Harness/design-parity-exceptions.md`, both pending.
