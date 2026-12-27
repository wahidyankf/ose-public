# ayokoding-www

Go (`net/http` + `html/template`) and htmx rewrite of the bilingual AyoKoding learning site.

## Run

```bash
go run ./cmd/ayokoding-www                 # listens on 127.0.0.1:3102
go run ./cmd/ayokoding-www --port 3200     # explicit flag wins
AYOKODING_WEB_PORT=3200 go run ./cmd/ayokoding-www
```

## Environment variables

Flags override variables: `--port` over `AYOKODING_WEB_PORT`, `--site-url` over `AYOKODING_WEB_SITE_URL`, and `--fixture` over `AYOKODING_WEB_FIXTURE`. Bare `PORT` is ignored. Test servers use `AYOKODING_WEB_PORT=3191`.

- `AYOKODING_WEB_PORT`: listen port, default 3102.
- `AYOKODING_WEB_SITE_URL`: origin for the sitemap, feed, robots `Sitemap` line, and canonical and alternate links, default `https://www.ayokoding.com`. It must be an absolute http or https origin with no path, query, fragment, or user information (one trailing slash is accepted). An invalid origin stops startup, and its message names the setting.
- `AYOKODING_WEB_CONTENT_DIR` and `AYOKODING_WEB_MANIFESTS_DIR`: roots of the real corpus, which the launcher serves by default from the repository root. An unreadable root stops startup before the listener opens; the server never falls back to the fixture.
- `AYOKODING_WEB_FIXTURE`: `parity` or `unavailable-catalog`. The canned fixture is served only when selected, for owned tests and authoring.
- `AYOKODING_WEB_SHOW_DRAFTS`: `true` shows draft lessons; drafts stay hidden otherwise.

## Routes and headers

- `GET /healthz` answers 200 with `ok` while the process serves.
- `GET /readyz` answers 200 with `ok` once the content catalog is loaded. It answers 503 with `not ready` while the catalog is missing, and from the moment a shutdown begins.
- Every response carries the DR-48 security headers. The scenario "Pages carry the edge security headers" in [http-caching.feature](../../specs/apps/ayokoding/www/behaviours/discovery/http-caching.feature) pins their values. The `/_release` probe belongs to the Caddy edge, not to this app.

## Shutdown

On SIGINT or SIGTERM the readiness flag turns off first, then the listener closes, and in-flight requests get up to 25 seconds to finish (`ShutdownBudget`). That budget is below the deploy unit's 30-second stop timeout. A clean drain exits 0. A failed drain exits non-zero and names the cause on stderr. The scenarios are in [operational-readiness.feature](../../specs/apps/ayokoding/www/behaviours/operations/operational-readiness.feature).

## Last-updated date

The lesson and section last-updated line shows the calendar date in the reader's browser time zone, in the earlier TypeScript site's long-date format (`en-US` for English, `id-ID` for Indonesian). The server writes the publication instant as RFC 3339 UTC in a `<time>` element's `datetime`, with that instant's UTC calendar date as its text. The small script `assets/js/last-updated.ts` rewrites that text to the reader's zone. A reader without JavaScript sees the UTC date. This is owner decision D25: near a UTC day boundary, a reader in another zone can see a neighbouring day.

## Targets (from the worktree root)

```bash
rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run ayokoding-www:test:quick
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- pnpm exec nx run ayokoding-www:test:integration
```

Go package patterns cover `./cmd/...`, `./internal/...`, and `./tests/...` only. The `content/` tree is course data, and its example programs are not part of this app, so package patterns never walk it.

`test:quick` runs lint, typecheck, Unit (99% floor), and the static behaviour gates. Integration and browser E2E never run inside quick. Runtime E2E proof lives in `ayokoding-www-be-e2e` (HTTP-only scenarios, request by request) and `ayokoding-www-fe-e2e` (browser scenarios, `<owner>:test:e2e`). `test:e2e` runs the Go end-to-end suite in `tests/e2e`: it builds `cmd/parity` into a temporary directory and runs that file, so it asserts the real output and exit status. `test:behaviour:coverage` checks the scenario references for the Playwright homes; it runs no browser or server.

`test:integration` runs the Go integration tests in `tests/bdd-integration` and `tests/integration`, then the
process-level Vitest tests in `tests/integration`, which `vitest.integration.config.ts` selects. The unit Vitest run
(`vitest.config.ts`) reads no file outside `tests/unit` and `assets/js`, so it does not run them.

## Parity tools

`cmd/parity` (use cases in [`internal/application/parity`](./internal/application/parity/README.md), command line in `internal/adapters/in/paritycli`) is the owner's parity-plan tool. Run it from the repository root, where relative paths resolve: `go -C apps/ayokoding-www run ./cmd/parity <subcommand>`.

- `inventory --sitemap FILE --source-revision REV --routes DIR [--export FILE] [--out FILE]` writes the previous site's URL inventory as JSON from a sitemap saved from the earlier TypeScript site's `/sitemap.xml`, with no network call. Its redirect export defaults to `internal/domain/redirect/testdata/www-redirects.json`. `--routes` has no default, so it is required.
- `gap-report --inventory FILE --base-url URL` requests each inventory URL once, follows no redirect, and prints a markdown report. A 200 passes; a 308 is recorded, not followed; any other status fails, grouped by cause.
- The crawl gate (`parity.CrawlInventory`, `parity.CrawlSitemap`) has no subcommand. The Integration test `tests/integration/crawl_test.go` and the godog crawl scenarios run it over the committed inventory `apps/ayokoding-www-be-e2e/fixtures/www-url-inventory.json`, which the `inventory` subcommand regenerates from the previous site's saved sitemap.
- `pixel-diff A.png B.png [--tolerance 0-255]` compares two PNG files of the same width and prints JSON: `ratio` (share of differing pixels), `extraHeight` (rows the taller image adds below the shorter one; 0 for equal heights), and `regions` (bounding box of each connected differing area). A pixel differs when a channel differs by more than the tolerance (default 0). Shared rows are compared; extra rows count as differing and form one full-width region. Images of different widths exit 2.

## Layout

Packages follow the [hexagonal layers](../../specs/apps/ayokoding/www/architecture.md#hexagonal-layers), which
`tests/architecture` defines and an Integration test enforces. The
[lint policy](../../specs/apps/ayokoding/www/architecture.md#lint-policy) runs every golangci-lint linter.

- `cmd/ayokoding-www` — launcher: flag/env resolution, listener.
- `cmd/parity` — parity tools entry (`inventory`, `gap-report`, `pixel-diff`).
- `internal/domain` — `content`, `coursepaths`, `benchmark`, `calculator`, `redirect`, and `search`.
- `internal/application` — `benchmarkpage` and `calculatorpage` build the tool views; `parity` holds the parity use
  cases.
- `internal/adapters/out` — `corpus` renders the Markdown corpus;
  `manifestfs`, `shareddata`, and `tooldata` read manifests and tool data; `httpfetch` makes the no-follow probe;
  `fixture` holds the canned pages.
- `internal/adapters/in/web` — router, config, and templates. `cache.go` alone writes `Cache-Control` and `ETag`.
- `internal/wiring` — composition root.
- The Learn pages (home, catalog, course, paths, arc, and path) are rendered by the `learn_*.go` files; `assets/js/progress.ts` fills their progress hooks.
- Shell (`layout.html`, `assets/js/shell.ts`, `assets/js/mobile-nav-width.ts`, `assets/js/search-dialog.ts`): the phone sheet, locale menu, skip target, and search dialog. A blocking script in `head` applies the theme.
- `tests/bdd` — godog glue over `specs/apps/ayokoding/www/behaviours`, unit driver only.
- `tests/e2e` — the parity CLI run as a built process (build tag `e2e`).
- `tests/integration`, `tests/fixtures` — httptest suites, the real-binary godog run (`tests/bdd-integration`), and
  the process-level build-assets contract (`build-assets.integration.test.ts`, run by `vitest.integration.config.ts`).
- `assets/js` — browser progress, copy, last-updated, shell, swap-focus, and search-dialog scripts, each unit-tested under Vitest (`test:unit:browser`).

## Operations notes

- Error page: the unavailable-catalog fixture answers the generic 500 retry page (`server.go`); only the catalog route reaches it.
- Benchmark sections (tiers, methodology, score basis) render from `internal/application/benchmarkpage`.
