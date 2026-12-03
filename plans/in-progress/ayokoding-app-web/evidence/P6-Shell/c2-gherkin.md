# C2: Gherkin decision for the P6-Shell parity work

## Decision

One scenario is added to `specs/apps/ayokoding/web/behaviours/shell/bilingual-shell.feature`:

```gherkin
  # Behaviour: AYB-061
  Scenario: The closed mobile navigation panel and its overlay stay hidden on phones
    When a reader opens a representative course page at "375" pixels wide
    Then the mobile navigation panel and its overlay are closed
```

## Why a scenario

The design-parity harness (RED baseline, `red-baseline-report.md`) shows every phone-width row (375 pixels) with
the closed mobile navigation panel drawn over the page. The cause is in the layout template: a `<style>` block in
the head sets `[data-nav="mobile"]` to `display: block`, which overrides the `hidden` attribute. The defect is an
observable contract (a closed panel is not visible on a phone), so it is kept as a behaviour, not only as a pixel
row.

## Bindings and RED

The feature file was already referenced by the suites, and the Unit and Integration suites bind by a wildcard
`@scenario` line, so no new suite line was needed. Each binding was added before the template change:

| Layer                                    | Binding                                                                | RED log                          | Exit | Failure                                                                                            |
| ---------------------------------------- | ---------------------------------------------------------------------- | -------------------------------- | ---- | -------------------------------------------------------------------------------------------------- |
| Unit (godog contract)                    | `tests/bdd/reg_shell_test.go` and `tests/internal/glue/steps_shell.go` | `c2-red-unit-run.raw.txt`        | 1    | `mobile navigation overlay is not rendered closed` (141 passed, 1 failed)                          |
| Integration (godog, adapter)             | `tests/bdd-integration/reg_shell_test.go`                              | `c2-red-integration-run.raw.txt` | 1    | same message (130 passed, 1 failed)                                                                |
| E2E (Playwright-BDD, real-corpus config) | `apps/ayokoding-web-fe-e2e/tests/e2e/steps/shell.steps.ts`             | `c2-red-e2e-run.raw.txt`         | 1    | `expect(locator).toBeHidden() failed` on `#mobile-nav` in chromium, firefox, and webkit (3 failed) |

The E2E scenario is untagged, so the real-corpus config runs it. The first E2E attempt used the fixture config, which
runs only `@fixture` scenarios and found no tests. That log is kept as `c2-red-e2e-fixture-config-run.raw.txt`; it is
not RED evidence.

## GREEN

The panel and overlay carry the `hidden` attribute, and the stylesheet's `[hidden]` rule keeps them closed at 375
pixels. The footer's About column no longer links to `about-ayokoding`, because the English landing test
(`TestLandingListsSectionsAndCareerPaths`) forbids that string on the landing page. That change is recorded as a
residual row in the exceptions file. Results and exit codes are in `c3-green-*.raw.txt`.

The Unit and Integration RED runs used the layout as it stood on the phase-1 commit (template unchanged).

## Build caching fix found during RED

The first Unit RED ran the cached `test:unit` target, which did not list the embedded templates and assets as inputs.
The integration and e2e binaries also depended on a stale `build` output. The `project.json` inputs for `build` and
`test:unit` now include `internal/web/templates/**/*` and `internal/web/assets/**/*`. The phase-1 harness run before
this fix measured the stale binary (its numbers equal the RED baseline to the region). That run is therefore not
evidence of the token change, and it is rerun after the fix (see `tokens-diff.md`).

## Theme default

No scenario is added for the theme default. The old app and the new app both render light with no stored value. See
`theme-default.md`.
