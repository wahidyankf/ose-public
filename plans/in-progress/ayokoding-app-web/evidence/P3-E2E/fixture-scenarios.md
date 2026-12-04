# P3-E2E fixture scenarios

Every `@fixture` scenario, with the reason it needs deterministic fixture data. The real corpus cannot supply the data
for these rows (see [moved-scenario-verification.md](./moved-scenario-verification.md)). Two of them also carry
`@fixture-unavailable` and run on the unavailable-catalog fixture.

Reconciled by `P7-FE` (2026-12-04): `P3-E2E` listed 5 scenarios, and later units added more. A search of
`specs/apps/ayokoding/web/behaviours` for `@fixture` now finds exactly the 10 scenarios below: 7 in the nine HTTP-only
files (be home) and 3 in browser files (fe home). `grep -rn "@fixture-until-" specs/apps/ayokoding/web/` prints nothing.

| Scenario                                                           | Feature file                                                  | Home and config                                                    | Reason the real corpus cannot supply the data                                                                                                                                        |
| ------------------------------------------------------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A draft lesson's route returns not found                           | `behaviours/content/content-rendering-http.feature`           | `ayokoding-web-be-e2e`, `playwright.fixture.config.ts`             | The draft lesson `draft-note` (`draft: true`) exists only in the parity fixture. The real corpus has no draft lesson; its two `draft: true` files are path index pages.              |
| A draft lesson is absent from search results                       | `behaviours/content/content-rendering-http.feature`           | `ayokoding-web-be-e2e`, `playwright.fixture.config.ts`             | Same draft lesson as the row above.                                                                                                                                                  |
| With AYOKODING_WEB_SHOW_DRAFTS set to true a draft lesson is shown | `behaviours/content/content-rendering-http.feature`           | `ayokoding-web-be-e2e`, `playwright.fixture.config.ts`             | Needs the same draft lesson, and a second server started with `AYOKODING_WEB_SHOW_DRAFTS=true` on a free port.                                                                       |
| A fixture-only old URL redirects 308 to its current page           | `behaviours/navigation/routes-and-navigation-http.feature`    | `ayokoding-web-be-e2e`, `playwright.fixture.config.ts`             | `/en/old-guide` has no redirect rule in `apps/ayokoding-www/src/redirects` or in `next.config.ts`, so only the fixture serves it.                                                    |
| A fixture is served only when one is selected                      | `behaviours/local-development/local-development-http.feature` | `ayokoding-web-be-e2e`, `playwright.fixture.config.ts`             | It asserts that the parity fixture's own lesson (`go-basics/hello-world`) is served only when `--fixture parity` is selected; the real corpus has no such lesson by definition.      |
| A catalog failure response is not stored                           | `behaviours/discovery/http-caching.feature`                   | `ayokoding-web-be-e2e`, `playwright.unavailable-catalog.config.ts` | The real corpus cannot lose its catalog without failing every other scenario, so the unavailable-catalog fixture (`--fixture unavailable-catalog`) answers the generic 500 on `/en`. |
| A server error shows a retry page that is not stored               | `behaviours/navigation/routes-and-navigation-http.feature`    | `ayokoding-web-be-e2e`, `playwright.unavailable-catalog.config.ts` | Same unavailable-catalog fixture as the row above.                                                                                                                                   |
| The locale switch preserves an available translated destination    | `behaviours/shell/bilingual-shell.feature`                    | `ayokoding-web-fe-e2e`, `playwright.fixture.config.ts`             | The real corpus has no translated en/id pair (no translation frontmatter, and only the root `_index.md` shares a path across locales); the seeded `go-basics` lesson has one.        |
| A malformed path definition is left out and other paths still open | `behaviours/courses/course-catalog-and-paths.feature`         | `ayokoding-web-fe-e2e`, `playwright.fixture.config.ts`             | No real path file is malformed; the parity fixture records `broken-manifest.json` as its malformed entry.                                                                            |
| An empty path category shows an intentional empty state            | `behaviours/courses/course-catalog-and-paths.feature`         | `ayokoding-web-fe-e2e`, `playwright.fixture.config.ts`             | No real path category is empty.                                                                                                                                                      |

## Selection check

- The be fixture config selects `@fixture and not @fixture-unavailable` in the nine HTTP-only files (the first five rows).
  Its run in [c4-be-e2e.raw.txt](../P7-FE/c4-be-e2e.raw.txt) executes 34 tests.
- The be unavailable-catalog config selects `@fixture-unavailable` (the next two rows) and executes 2 tests.
- The be real-corpus config selects `not @fixture` and executes 46 tests, none of them a `@fixture` scenario.
- The fe real-corpus config selects `not @fixture` in every browser file: 465 tests on chromium, firefox, and webkit before
  `P7-FE` ([gate-fe-e2e-baseline.raw.txt](../P7-FE/gate-fe-e2e-baseline.raw.txt)) and 474 after it, because the three
  AC-22 scenarios add 9 ([c4-fe-e2e.raw.txt](../P7-FE/c4-fe-e2e.raw.txt)). Its fixture config selects `@fixture` in the
  browser files (the last three rows) and executes 9 tests, three scenarios on three browsers.
- Every scenario of the nine HTTP-only files is bound by the be home. Every other scenario is bound by the fe home: by its
  real-corpus config unless it carries `@fixture`, and by its fixture config when it does. `P3-Corpus` removed the
  `AYOKODING_WEB_FIXTURE=parity` switch from both real-corpus configs.
