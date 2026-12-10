# ayokoding-web-fe-e2e

Dedicated Playwright adapter for the Go rewrite's public browser boundary. It proves the corpus's browser scenarios through a
real browser against the real Go server. The HTTP-only scenarios are bound by `ayokoding-web-be-e2e`.

## Targets

| Target                    | What it runs                                                                                                                                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typecheck`               | `npx tsc --noEmit`                                                                                                                                                                                                         |
| `lint`                    | `npx oxlint .`                                                                                                                                                                                                             |
| `test:quick`              | `typecheck`, `lint`, `test:behaviour:coverage`. It starts no server and no browser.                                                                                                                                        |
| `test:e2e`                | `bddgen` and `playwright test` on `playwright.real-corpus.config.ts`, for Chromium, Firefox, and WebKit, on port 3191. `dependsOn` the `build` target of `ayokoding-web`. The command builds nothing.                      |
| `test:behaviour:coverage` | `./rhino behaviour coverage validate`                                                                                                                                                                                      |
| `test:e2e:design-parity`  | `playwright.design-parity.config.ts`: the design-parity capture of both sites, with owned servers on 3101 (old app) and 3191 (new app). Not part of `test:quick` or CI. `dependsOn` the `build` target of `ayokoding-web`. |
| `test:e2e:ui`             | The real-corpus config in Playwright UI mode                                                                                                                                                                               |
| `test:e2e:report`         | The Playwright HTML report                                                                                                                                                                                                 |
| `deps:audit`              | `npm audit`                                                                                                                                                                                                                |

Layers this home omits, and why:

- **Unit and Integration.** The `ayokoding-web` Go module owns both layers.
- **Design-parity harness.** The design-parity harness is test-support code with no Unit or Integration adapter, because
  the Dedicated E2E project row of the BDD standard allows only its owner's corpus. Its pixel logic is Unit-tested in
  `apps/ayokoding-web` and runs through `parity pixel-diff`, which the harness starts with a spawn. The harness is reached
  only through `test:e2e:design-parity`.

The design-parity target has no server reuse and no retry of tests. Its old-app webServer retries the Next.js start up to
three times, because Next.js exits with code 1 on some starts to show its upgrade reminder. The old app's dev server
rewrites `apps/ayokoding-www/next-env.d.ts` and creates `apps/ayokoding-www/AGENTS.md`; revert both after each run.

## Corpus and config

The home consumes `specs/apps/ayokoding/web/behaviours/` and owns no corpus. `playwright.real-corpus.config.ts` binds every
feature file except the nine HTTP-only files, which `ayokoding-web-be-e2e` binds, and `operations/operational-readiness.feature`,
whose steps only the Go suite binds. Its tag expression is `not @fixture`: every other scenario runs on the real corpus, and no tag
that waits for a later unit remains in the corpus.

Steps find their witnesses in the real corpus by rule (`tests/e2e/support/witness.ts`), never by a copied title or slug. The
three AC-22 scenarios (`A real lesson shows its outline, copyable code, and previous and next links`, `The catalog opens a
real course and a real path from their cards`, and `Completion on a real lesson survives a reload`) use the finders for a
lesson with headings, code, and a lesson on each side, for the first course and path cards, and for a published lesson.

The config has one `bdd-<browser>` project and one `specs-<browser>` project per browser. The `specs-<browser>` projects run
`tests/e2e/browser-progress.spec.ts` and `tests/e2e/playwright-owned-server.spec.ts`. The htmx fragment spec moved to the
HTTP home (`ayokoding-web-be-e2e`) in `P5-Surfaces`, as request-level tests.

`playwright.fixture.config.ts` runs the browser scenarios that need the parity fixture (`AYOKODING_WEB_FIXTURE=parity`, port
3191): those tagged `@fixture`, which have no real-corpus witness.

## Server and settings

- Playwright starts the built Go binary on port 3191 with `reuseExistingServer: false`. This home has no `BASE_URL` mode,
  and always starts its own server.
- `retries: 0`, `trace: "retain-on-failure"`, one worker, no `test.skip`.
- Timeouts: the test timeout is 15 s and the server-start timeout is 10 s. The measured basis is in
  [server-start-measure.txt](../../plans/done/2026-12-07__ayokoding-app-web/evidence/P3-E2E/server-start-measure.txt).
- The browsers must be installed on the host (`npx playwright install`). The repository's CI action runs the same command.

## Layout

- `tests/e2e/steps/*.steps.ts`: one step file per browser domain.
- `tests/e2e/support/*.ts`: per-test state, storage records, network recording, and owned-server helpers. No
  `Given`/`When`/`Then` calls live there.
- `tests/e2e/*.spec.ts`: the three ordinary specs above.
- `tests/e2e/design/design-parity.spec.ts` and `tests/e2e/support/design-parity.ts`: the design-parity capture, structural
  checks, and the `parity pixel-diff` spawn, run only by `playwright.design-parity.config.ts`. `DESIGN_PARITY_MASK=accepted` is the closing-run mode that masks the accepted shell rectangles (D27); unset is the RED and noise mode.
- `tests/e2e/fixtures/`: suite-owned storage-record fixtures.
