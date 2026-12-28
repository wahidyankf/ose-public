# ayokoding-www-be-e2e

Playwright `playwright-bdd` home for the HTTP boundary of the Go web app. It runs the nine HTTP-only feature files and
the operations readiness file of the corpus in `specs/apps/ayokoding/www/behaviours/` through `request` only. It has no
browser project.

## Targets

| Target                    | What it runs                                                                                                                                                                                                                                                                 |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `typecheck`               | `pnpm exec tsc --noEmit`                                                                                                                                                                                                                                                     |
| `lint`                    | `pnpm exec oxlint -c ../../.oxlintrc.json --deny-warnings --type-aware --report-unused-disable-directives .`                                                                                                                                                                 |
| `test:quick`              | `typecheck`, `lint`, `test:behaviour:coverage`. It starts no server and no browser.                                                                                                                                                                                          |
| `test:e2e`                | The fixture config, then the unavailable-catalog config, then the real-corpus config, one after another, on port 3191. With `BASE_URL` set, only the real-corpus config runs, against that address, and no server starts. `dependsOn` the `build` target of `ayokoding-www`. |
| `test:behaviour:coverage` | `./rhino behaviour coverage validate`                                                                                                                                                                                                                                        |
| `test:e2e:ui`             | The real-corpus config in Playwright UI mode                                                                                                                                                                                                                                 |
| `test:e2e:report`         | The Playwright HTML report                                                                                                                                                                                                                                                   |
| `deps:audit`              | `pnpm audit --audit-level=low`                                                                                                                                                                                                                                               |

Layers this home omits, and why:

- **Unit and Integration.** The `ayokoding-www` Go module owns both layers. This home owns neither in-process decision
  logic nor a local-resource boundary, so it has no `test:unit` or `test:integration` target.
- **Browser.** The HTTP boundary is proved with `request` only. Browser behaviour belongs to
  `ayokoding-www-fe-e2e`.

## Corpus and configs

The home consumes `specs/apps/ayokoding/www/behaviours/`. It owns no corpus.

- `playwright.real-corpus.config.ts` binds the nine HTTP-only files and `operations/operational-readiness.feature`, with
  `not @fixture and not @e2e-exempt`. With `BASE_URL` set it adds `and not @local-binary`.
- `playwright.fixture.config.ts` binds the same nine files, `@fixture and not @fixture-unavailable`. It runs the parity
  fixture. Its `http-specs` project runs the request-level `htmx-fragments.spec.ts` over the same fixture, with no browser,
  and `crawl.spec.ts`, which runs the crawler against its own local stub server.
- `playwright.unavailable-catalog.config.ts` binds the same nine files, `@fixture-unavailable`. It starts the launcher with
  `--fixture unavailable-catalog`, so the catalog is down. Its readiness is the listening port, not a 200, because that
  catalog answers 500 by design.

The nine files are `content/content-rendering-http.feature`, `navigation/routes-and-navigation-http.feature`,
`search/search-http.feature`, `local-development/local-development-http.feature`, `discovery/discovery-documents.feature`,
and the later-unit files `content/content-tree-routes.feature`, `navigation/url-compatibility.feature`,
`navigation/entry-pages-http.feature`, `discovery/http-caching.feature`. A file that a later unit creates matches nothing
until it exists.

The operations readiness file belongs to the real-corpus config alone. Its loading-catalog scenario is `@e2e-exempt`:
the binary loads its content before it listens, so no request reaches that state. `ayokoding-www:test:integration`
proves it in `tests/integration/readiness_loading_test.go`.

The file carries the feature-level tag `@local-binary`. Its scenarios probe `/healthz` and `/readyz` and signal a
binary that this run starts. The live site does not promise either: its reverse proxy answers 404 for both routes by
design. So the read-only `BASE_URL` run leaves the whole file out, and every local run keeps its six non-exempt
scenarios.

## Server and settings

- Playwright starts the built Go binary on port 3191 with `reuseExistingServer: false`, except in the read-only
  `BASE_URL` mode, where it starts none.
- `retries: 0`, `trace: "retain-on-failure"`, one worker, no `test.skip`.
- Timeouts: the test timeout is 15 s and the server-start timeout is 10 s in each config. The measured basis is in
  [server-start-measure.txt](https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/evidence/P3-E2E/server-start-measure.txt).
- The two URL-compatibility crawls set their own test timeout from the number of addresses they request
  (`crawlTestTimeoutMs` in `tests/e2e/support/crawl.ts`): a local run plans 250 ms per request slot, and a `BASE_URL`
  run plans 1 s per slot, each at `maxCrawlConcurrency` (8) in flight, plus a 30 s setup allowance. Each GET has a
  10 s bound and is never retried.
- One scenario starts a second server (draft viewing on) on a free loopback port. The start is a single attempt: a port
  collision fails the scenario and is not retried.

## Read-only `BASE_URL` mode

With `BASE_URL` set, `test:e2e` runs only the real-corpus config, against that address. It starts no server and runs the
fixture config not at all. It also skips every `@local-binary` scenario, because a remote site promises only its public
contract. A local `test:e2e` run, with `BASE_URL` unset, runs them all. The steps issue GET requests only. The crawl steps issue GET requests only, so this read-only
mode runs them.

The origin that expected URLs (canonical, sitemap, feed, robots) are built from is `AYOKODING_WEB_SITE_URL` when it is
set, and otherwise the `BASE_URL` origin (`resolveSiteOrigin` in `tests/e2e/support/origin.ts`).

## Layout

- `tests/e2e/steps/*.steps.ts`: one step file per destination feature, plus `common` and `lifecycle`.
- `tests/e2e/support/`: scenario state keyed by the request context, the HTTP helpers, and the owned-server helper.
  No `Given`/`When`/`Then` calls live there.
- `tests/e2e/support/crawl.ts`: the crawler adapter (`followChain`, `crawlInventory`, `crawlSitemap`, `parseInventory`).
  It has no `Given`/`When`/`Then` calls; the url-compatibility steps call it.
