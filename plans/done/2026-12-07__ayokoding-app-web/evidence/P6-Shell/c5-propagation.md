# C5: propagation of the P6-Shell change

## Search

Terms: `data-nav`, `mobile navigation`, `mobile-nav`, `theme toggle`, `data-theme`, `site.css`, `ayk-`, `about-ayokoding`,
`header`, `footer`.

Scope: `docs/`, `specs/apps/ayokoding/web/`, `apps/ayokoding-web/README.md`, `apps/ayokoding-web-fe-e2e/README.md`,
`apps/ayokoding-web/internal/`, `apps/ayokoding-web/project.json`.

## Hits and decisions

| Location                                                                                                                                             | Hit                                                                                           | Decision                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `specs/apps/ayokoding/web/behaviours/shell/bilingual-shell.feature`                                                                                  | AYB-061 added                                                                                 | Kept. The scenario is the contract for the closed phone panel.                                                                              |
| `specs/apps/ayokoding/web/behaviours/shell/README.md`                                                                                                | Says the shell covers mobile navigation, theme persistence, and that bindings are implemented | Still accurate. The new scenario is bound at Unit, Integration, and E2E. No edit.                                                           |
| `specs/apps/ayokoding/web/behaviours/local-development/local-development-http.feature`                                                               | Asserts `/assets/css/site.css` answers 200                                                    | Still true. No edit.                                                                                                                        |
| `specs/apps/ayokoding/web/architecture.md`                                                                                                           | No shell or styling content                                                                   | The as-built boundary (Go server, templates, embedded assets) is unchanged. No edit.                                                        |
| `apps/ayokoding-web/README.md`                                                                                                                       | Describes `internal/web` templates and fingerprinted assets                                   | Still accurate. The shell is a template and stylesheet change. No edit.                                                                     |
| `apps/ayokoding-web-fe-e2e/README.md`                                                                                                                | No shell detail                                                                               | No edit.                                                                                                                                    |
| `docs/explanation/software-engineering/platform-web/tools/fe-nextjs/styling.md`, `.../fe-react/styling.md`, `.../fe-react/component-architecture.md` | Generic stack guidance, no ayokoding reference                                                | Not about this app. No edit.                                                                                                                |
| `docs/reference/web-sites.md`, `docs/reference/monorepo-structure.md`, `docs/reference/gate-inventory.md`                                            | Ports, project list, gate list                                                                | Unchanged by this work. No edit.                                                                                                            |
| `apps/ayokoding-web/project.json`                                                                                                                    | Cache inputs for `build` and `test:unit` did not include the embedded templates and assets    | Fixed. Both targets now list `internal/web/templates/**/*` and `internal/web/assets/**/*`. Also added to `test:unit` (see `c2-gherkin.md`). |
| `apps/ayokoding-web/internal/web/entrypages_test.go`                                                                                                 | Forbids `about-ayokoding` on the English landing                                              | Kept as the contract. The footer About link was removed to satisfy it. Recorded as a residual row.                                          |

## Result

Two source changes were needed for propagation (the Nx input list, and the footer About link). No document or spec
other than the feature file needed an edit. The search found no second copy of the mobile panel or theme contract.
