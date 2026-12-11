# ayokoding-web

Go (`net/http` + `html/template`) and htmx rewrite of the bilingual AyoKoding learning site. P1H owns the godog harness, module scaffold, and in-memory doubles; domain logic lands in P2.

## Run

```bash
go run ./cmd/ayokoding-web                 # listens on 127.0.0.1:3102
go run ./cmd/ayokoding-web --port 3200     # explicit flag wins
AYOKODING_WEB_PORT=3200 go run ./cmd/ayokoding-web
```

Port precedence: `--port` flag, then `AYOKODING_WEB_PORT`, then 3102. Bare `PORT` is ignored. Test servers use `AYOKODING_WEB_PORT=3191`.

Site origin precedence: `--site-url` flag, then `AYOKODING_WEB_SITE_URL`, then `https://www.ayokoding.com`. The origin is an absolute http or https origin with no path, query, fragment, or user information (one trailing slash is accepted). The sitemap, feed, robots `Sitemap` line, and canonical and alternate links use it. An invalid origin stops startup and its message names the setting.

## Corpus

The launcher serves the real corpus by default: the content and course manifests under the repository root (the nearest ancestor of the working directory holding `repo-config.yml`). The content root is `apps/ayokoding-web/content`, and the manifests root is `apps/ayokoding-web/manifests`.

`AYOKODING_WEB_CONTENT_DIR` and `AYOKODING_WEB_MANIFESTS_DIR` name either root explicitly. An unreadable root stops startup before the listener opens; the server never falls back to the fixture.

The canned fixture is served only when selected, with `--fixture parity` (or `unavailable-catalog`) or `AYOKODING_WEB_FIXTURE`. It is for owned tests and authoring. Drafts stay hidden unless `AYOKODING_WEB_SHOW_DRAFTS=true`.

## Last-updated date

The lesson and section last-updated line shows the calendar date in the reader's browser time zone, in the earlier TypeScript site's long-date format (`en-US` for English, `id-ID` for Indonesian). The server writes the publication instant as RFC 3339 UTC in a `<time>` element's `datetime`, with that instant's UTC calendar date as its text. The small script `assets/js/last-updated.ts` rewrites that text to the reader's zone. A reader without JavaScript sees the UTC date. This is owner decision D25: near a UTC day boundary, a reader in another zone can see a neighbouring day.

## Targets (from the worktree root)

```bash
rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web:test:quick
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-web:test:integration
```

Go package patterns cover `./cmd/...`, `./internal/...`, and `./tests/...` only. The `content/` tree is course data, and its example programs are not part of this app, so package patterns never walk it.

`test:quick` runs lint, typecheck, Unit (99% floor), and the static behaviour gates. Integration and browser E2E never run inside quick. Runtime E2E proof lives in `ayokoding-web-be-e2e` (HTTP-only scenarios, request by request) and `ayokoding-web-fe-e2e` (browser scenarios, `<owner>:test:e2e`). `test:behaviour:coverage` checks the `e2e` adapter reference, which asserts only that the corpus keeps its shape for those owners; it runs no browser or server.

## Parity tools

`cmd/parity` (use cases in [`internal/application/parity`](./internal/application/parity/README.md), command line in `internal/adapters/in/paritycli`) is the owner's parity-plan tool. Run it from the repository root, where relative paths resolve: `go -C apps/ayokoding-web run ./cmd/parity <subcommand>`.

- `inventory --sitemap FILE --source-revision REV --routes DIR [--export FILE] [--out FILE]` writes the previous site's URL inventory as JSON from a sitemap saved from the earlier TypeScript site's `/sitemap.xml`, with no network call. Its redirect export defaults to `internal/domain/redirect/testdata/www-redirects.json`. `--routes` has no default, so it is required.
- `gap-report --inventory FILE --base-url URL` requests each inventory URL once, follows no redirect, and prints a markdown report. A 200 passes; a 308 is recorded, not followed; any other status fails, grouped by cause.
- The crawl gate (`parity.CrawlInventory`, `parity.CrawlSitemap`) has no subcommand. The Integration test `tests/integration/crawl_test.go` and the godog crawl scenarios run it over the committed inventory `apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json`, which the `inventory` subcommand regenerates from the previous site's saved sitemap.
- `pixel-diff A.png B.png [--tolerance 0-255]` compares two PNG files of the same width and prints JSON: `ratio` (share of differing pixels), `extraHeight` (rows the taller image adds below the shorter one; 0 for equal heights), and `regions` (bounding box of each connected differing area). A pixel differs when a channel differs by more than the tolerance (default 0). Shared rows are compared; extra rows count as differing and form one full-width region. Images of different widths exit 2.

## Layout

Packages follow the [hexagonal layers](../../specs/apps/ayokoding/web/architecture.md#hexagonal-layers): domain,
application, inbound and outbound adapters, wiring, and commands. `tests/architecture` holds the dependency rule and
`tests/integration/architecture_test.go` enforces it; the [lint policy](../../specs/apps/ayokoding/web/architecture.md#lint-policy)
runs every golangci-lint linter.

- `cmd/ayokoding-web` — launcher: flag/env resolution, listener.
- `cmd/parity` — parity tools entry (`inventory`, `gap-report`, `pixel-diff`).
- `internal/application/parity` — the parity use cases (inventory, crawl, gap report, pixel diff); `internal/adapters/in/paritycli` parses the command line, `internal/adapters/out/httpfetch` makes the no-follow probe, and `internal/wiring` supplies the process surface.
- `internal/domain/redirect` — the ordered redirect table (`redirects.go`), its drift test against `testdata/www-redirects.json`, and the redirect-chain walk (`redirect_chain.go`).
- `internal/adapters/in/web` — router, config, templates, and the fixture `Deps` assembly (`FixtureDeps`). `sidebar.go` builds the content sidebar tree and `breadcrumbs.go` the breadcrumb trail; `templates/layout.html` defines the shared `sidebar`, `breadcrumb`, and search dialog partials. `cache.go` alone writes `Cache-Control` and `ETag`. Pages and discovery documents answer 304 when revalidated; see [Production caching](../../specs/apps/ayokoding/web/architecture.md#production-caching). Entry pages (locale landing, browse index, tools index) live in `entrypages.go` with the shared `templates/card.html` partial; their specific routes sit ahead of the generic `/{locale}/{slug...}` route. The server answers the redirect rules of `internal/domain/redirect`.
- `internal/wiring` — composition root: `SeedDeps` and `SeedFixtureDeps` build the served `Deps` from the corpus, manifest, fixture, and tool-data adapters; `ParityHost` wires the parity tools.
- `internal/adapters/out/fixture` — the canned pages, learning paths, and fixture redirect; `internal/adapters/out/tooldata` decodes the shared tool datasets.
- The Learn pages render the earlier TypeScript site's Learn home, course catalog, course landing, paths hub, category, arc, and path landing. Files by page: home (`server.go`, `learn_cards.go`, `templates/learn.html`); catalog (`learn_catalog.go`, `templates/catalog.html`); course (`learn_course.go`, `templates/course.html`); paths hub and category (`learn_paths.go`, `templates/paths.html`); arc (`learn_arc.go`); path (`learn_path.go`, `templates/path.html`). `coursepaths` keeps each path's description, goals, arc, phase kinds, and outcome sentences, and each course's hours estimate, for these pages. Progress hooks (`data-progress-slot`, `data-progress-control`, `data-course-progress`, `data-lesson-marker`, `reset-control`, and the path landing's `data-path-progress`, `data-phase-progress`, `data-course-status`) are filled by `assets/js/progress.ts`.
- `internal/domain/content` — the content catalog (pages, tree, drafts) and the pure path, slug, heading, shortcode and link rules; `internal/adapters/out/corpus` loads the markdown corpus from an `fs.FS`, renders it with goldmark, chroma and bluemonday, and highlights a page on display.
- `internal/domain/coursepaths` — learning paths, courses, manifest parsing, ID validation and prerequisite order; `internal/adapters/out/manifestfs` reads the manifests from an `fs.FS`.
- `internal/domain/benchmark` — the AI benchmark dataset, scoring, consensus tiers, score basis, and URL state; `internal/application/benchmarkpage` builds the page and fragment views from it.
- `internal/domain/calculator` — figures (`calc.go`), the dataset, FX, roles, baselines, and the URL state codec (`urlstate.go`).
- `internal/application/calculatorpage` — the page and fragment views: the form (`fragment.go`), the tables (`savings_table.go`, `cost_table.go`, `min_role_table.go`), and the page copy.
- Shell (`layout.html`, `assets/js/shell.ts`, `assets/js/mobile-nav-width.ts`, `assets/js/search-dialog.ts`): the phone sheet, locale menu, skip target, and search dialog. A blocking script in `head` applies the theme.
- `internal/domain/search` — locale-scoped index. `build.go` indexes the content tree with the tool pages in each locale; `search.go` answers queries.
- `tests/bdd` — godog glue over `specs/apps/ayokoding/web/behaviours`.
- `tests/integration`, `tests/fixtures` — httptest suites and synthetic corpus.
- `assets/js` — browser progress, copy, last-updated, shell, swap-focus, and search-dialog scripts, each unit-tested under Vitest (`test:unit:browser`).

## Operations notes

- Error page: the unavailable-catalog fixture answers the generic 500 retry page (`server.go`); only the catalog route reaches it.
- Benchmark sections (tiers, methodology, score basis) render from `internal/application/benchmarkpage`.
