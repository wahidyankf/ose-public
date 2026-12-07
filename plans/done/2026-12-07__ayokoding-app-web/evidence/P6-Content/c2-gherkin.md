# C2: Gherkin decision for the P6-Content work

## Decision

No new scenario is added to `specs/apps/ayokoding/web/behaviours/`. The C2 exemption applies: the harness diff is the
RED proof for each region, as `tech-docs/008-bdd-delta-map.md` has no P6-Content row.

Two existing scenario bindings change, because the work makes their old expectations wrong. Each change is a
separate decision for the Phase 6 reviewer:

| Scenario (existing)                                                                                     | Binding                                                                                                | Change                                                                                 | Why                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AYB-042 "A resized sidebar retains its width within supported bounds" (`shell/bilingual-shell.feature`) | Unit godog `StepSidebarUsesSavedWidth` in `tests/internal/glue/steps_shell.go`                         | Asserts `--sidebar-width: 250px` and `progress.js` instead of `--sidebar-width: 240px` | The server renders the old app's `DEFAULT_WIDTH` (250, `libs/web-ui/src/primitives/resizable-panel/width-model.ts`). The saved width is applied client-side; the e2e binding (`shell.steps.ts`) proves that restore. The 240 value was never the old app's default.                |
| "Breadcrumbs link to the section and course ancestors" (`navigation/routes-and-navigation.feature`)     | Unit godog `StepBreadcrumbsLinkCurrentSectionCourseAncestors` in `tests/internal/glue/steps_routes.go` | Marker `Start` becomes `Learning`                                                      | The old app's `buildBreadcrumbs` (`apps/ayokoding-www/src/app/[locale]/(content)/[...slug]/page.tsx`) labels each folder from its slug, so the section crumb reads "Learning". The `Start` text came from the fixture's `SectionTitle`, which the new breadcrumb no longer prints. |

## Why no scenario for the other regions

The harness found these observable contracts. Each is already named by an existing scenario, or is presentation only:

- Sidebar ancestors open and the active page is marked: existing "The sidebar marks the active page and opens its
  ancestors" (`routes-and-navigation.feature`). Its unit binding checks markers. The tree behaviour is proved by the
  Go unit tests in `apps/ayokoding-web/internal/web/sidebar_test.go` (RED `c3-red-unit-sidebar.raw.txt`, GREEN
  `c3-green-unit-sidebar.raw.txt`).
- Breadcrumbs and previous and next lessons: existing scenarios in `routes-and-navigation.feature`. The previous and
  next titles are proved by `apps/ayokoding-web/internal/web/neighbors_test.go` (RED `c3-red-unit-breadcrumbs.raw.txt`).
- Table of contents links to body headings: existing "The table of contents links to stable body heading anchors"
  (`content/content-rendering.feature`).
- Search dialog open, results, empty, and Escape: existing `search/search.feature` scenarios. The dialog's overlay
  styling is presentation, and the harness does not capture the open state (see the decision below).
- Sidebar hidden below 768 pixels and the TOC shown from 1280 pixels: presentation breakpoints only. They are visible
  in CSS, not in the DOM, so a Unit or Integration layer cannot observe them, and an E2E scenario would be a new
  durable contract with no owner decision. Recorded as a residual, not as a scenario.

## Decision for the reviewer: the harness has no search-dialog capture

The plan's search-dialog box asks for the open, results, and empty states. The design-parity harness captures whole
pages only (`apps/ayokoding-web-fe-e2e/tests/e2e/design/design-parity.spec.ts`), and the dialog is closed on every page
capture. So the harness cannot show these states. No new capture was added. The overlay styling copies the old
`CommandDialog` and `DialogOverlay` classes by name (`libs/web-ui/src/primitives/command/command.tsx`,
`dialog/dialog.tsx`). The existing e2e search scenarios prove the states behave.
