# C5: propagation of the content work

Search: the terms `240px`, `No results.`, `sidebar`, `breadcrumb`, `prev-next`, `previous and next`, `table of
contents`, `search dialog`, and `search-dialog` across the five targets in the brief.

| Target                                                     | Hit                                                                                                              | Decision                                                                                                                                     |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/ayokoding-web/README.md`                             | `internal/web` layout bullet named no sidebar or breadcrumb file.                                                | Edited: names `sidebar.go`, `breadcrumbs.go`, and the shared `sidebar`, `breadcrumb`, and search dialog partials in `templates/layout.html`. |
| `apps/ayokoding-web-fe-e2e/README.md`                      | No sidebar, breadcrumb, TOC, or search reference.                                                                | No change.                                                                                                                                   |
| `specs/apps/ayokoding/web/architecture.md`                 | Describes the template and cache layers only; no sidebar, breadcrumb, or search layout.                          | No change.                                                                                                                                   |
| `specs/apps/ayokoding/web/behaviours/shell/README.md`      | Says "sidebar width" with no value; the bindings are implemented.                                                | No change. The 240 to 250 default change is in the bindings (`steps_shell.go`, `shell.steps.ts`), not in this index.                         |
| `specs/apps/ayokoding/web/behaviours/navigation/README.md` | Lists sidebar location, breadcrumbs, and previous and next lessons; these are the behaviours this unit delivers. | No change. The index is correct as written.                                                                                                  |

Other search results: no file outside the worktree was changed. `apps/ayokoding-www` is unchanged. Within `apps/ayokoding-web`
(`internal` and `tests`), the `No results.` string appeared only in `internal/web/templates/search.html`, which this
unit changed.

Decisions for review:

1. The `240px` default is gone from the server markup and the godog step. The reference value is 250 (the old app's
   `DEFAULT_WIDTH` in `libs/web-ui/src/primitives/resizable-panel/width-model.ts`). See P6C-11.
2. The breadcrumb section label reads the folder name ("Learning"), not the fixture section title. The
   `routes-and-navigation.feature` binding changed from `Start` to `Learning` for this reason (see `c2-gherkin.md`).
3. The Indonesian empty-state copy in the search fragment is not localized. See P6C-09.
