# ayokoding-web

Go (`net/http` + `html/template`) + htmx rewrite of the bilingual AyoKoding
learning site. P1H owns the godog harness, the module scaffold, and the
in-memory doubles; domain logic lands in P2.

## Run

```bash
go run ./cmd/ayokoding-web                 # listens on 127.0.0.1:3102
go run ./cmd/ayokoding-web --port 3200     # explicit flag wins
AYOKODING_WEB_PORT=3200 go run ./cmd/ayokoding-web
```

Port precedence: `--port` flag, then `AYOKODING_WEB_PORT`, then 3102. Bare
`PORT` is ignored. Test servers use `AYOKODING_WEB_PORT=3191`.

Site origin precedence: `--site-url` flag, then `AYOKODING_WEB_SITE_URL`, then `https://www.ayokoding.com`. The origin
is an absolute http or https origin with no path, query, fragment, or user information (one trailing slash is
accepted). The sitemap, feed, robots `Sitemap` line, and canonical and alternate links are built from it. An invalid
origin stops startup with a message that names the setting.

## Corpus

A default start serves the real corpus: the repository's content and course manifests. The launcher finds the
repository root as the nearest ancestor of the working directory that holds `repo-config.yml`. The content root is the
first existing of `apps/ayokoding-web/content` and `apps/ayokoding-www/content`. The manifests root is the first existing
of `apps/ayokoding-web/manifests` and `apps/ayokoding-www/src/features/course-paths/manifests`.

`AYOKODING_WEB_CONTENT_DIR` and `AYOKODING_WEB_MANIFESTS_DIR` name either root explicitly. A root that cannot be read
stops startup before the listener opens, and the server never falls back to the fixture.

The canned fixture is served only when one is selected, with `--fixture parity` (or `unavailable-catalog`) or with
`AYOKODING_WEB_FIXTURE`. It is for owned tests and authoring. Drafts stay hidden unless `AYOKODING_WEB_SHOW_DRAFTS=true`.

## Last-updated date

The lesson and section last-updated line shows the calendar date of the reader's browser time zone, in the old app's
long-date format (`en-US` for English, `id-ID` for Indonesian). The server writes the publication instant in RFC 3339 UTC
as the `datetime` of a `<time>` element, and the UTC calendar date of that instant as its text. The small script
`assets/js/last-updated.ts` rewrites that text to the reader's zone. A reader without JavaScript sees the UTC date. This
is owner decision D25: a date near a UTC day boundary can show a neighbouring day to a reader in another time zone.

## Targets (from the worktree root)

```bash
rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web:test:quick
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-web:test:integration
```

`test:quick` runs lint, typecheck, Unit (99% floor), and the static behaviour
gates. Integration and browser E2E never run inside quick. Runtime E2E
proof lives in two dedicated owners: `ayokoding-web-be-e2e` proves the HTTP-only
scenarios request by request, and `ayokoding-web-fe-e2e` proves the browser
scenarios (`<owner>:test:e2e`). The `e2e` adapter reference checked by
`test:behaviour:coverage` only asserts that the corpus keeps its shape for those
owners; it runs no browser or server here.

## Parity tools

`cmd/parity` (logic in `internal/parity`) is the owner's tool for the parity plan. Run it from the repository root with
`go -C apps/ayokoding-web run ./cmd/parity <subcommand>`. Relative paths resolve against the repository root.

- `inventory --sitemap FILE --source-revision REV [--routes DIR] [--export FILE] [--out FILE]` writes the old site's URL
  inventory as JSON. The sitemap is a file saved from the old app's `/sitemap.xml`, so the command makes no network call.
  The redirect export defaults to `internal/web/testdata/www-redirects.json`, which the recorded Node command in the
  plan's P3-Inventory unit writes from the old www redirect modules.
- `gap-report --inventory FILE --base-url URL` requests each inventory URL once, follows no redirect, and prints a
  markdown report. A 200 passes, a 308 is recorded and not followed, and any other status fails, grouped by cause.
- `pixel-diff A.png B.png [--tolerance 0-255]` compares two PNG files of the same width and prints JSON with `ratio` (the
  share of differing pixels), `extraHeight` (the rows the taller image adds below the shorter one, 0 for images of the
  same height), and `regions` (the bounding box of each connected differing area). A pixel differs when a channel differs
  by more than the tolerance (default 0). The rows both images share are compared; the extra rows count as differing and
  appear as one full-width region. Images of different widths exit 2. The design-parity harness of the fe home calls it.

## Layout

- `cmd/ayokoding-web` — launcher: flag/env resolution, listener.
- `cmd/parity` — parity tools entry (`inventory`, `gap-report`, `pixel-diff`); see above.
- `internal/parity` — parity inventory, gap report, and pixel diff logic; reads only through an injected host.
- `internal/web` — router, config, templates, fixture seed. `sidebar.go` builds the content sidebar tree and
  `breadcrumbs.go` the breadcrumb trail; `templates/layout.html` defines the shared `sidebar`, `breadcrumb`, and search
  dialog partials. `cache.go` is the one place that writes `Cache-Control` and
  `ETag`: pages and discovery documents revalidate with a strong validator and answer 304, fingerprinted assets (the
  `?v=` the layout links) are immutable for a year, permanent redirects are cached for an hour, and fragments, errors,
  and every fixture-mode response are `no-store`. The entry pages (locale landing, browse index, tools index)
  are `entrypages.go` with the shared `templates/card.html` partial; their specific routes sit ahead of the generic
  `/{locale}/{slug...}` route. The ordered redirect table is `redirects.go`; its drift test
  `redirects_drift_test.go` compares every rule with `testdata/www-redirects.json`; `redirect_chain.go` follows a chain.
- The Learn pages render the old app's Learn home, course catalog, course landing, paths hub, category, arc, and path
  landing. The Learn home handler is in `server.go`, with its cards in `learn_cards.go` and `templates/learn.html`. The
  catalog is `learn_catalog.go` and `templates/catalog.html`. The course landing is `learn_course.go` and
  `templates/course.html`. The paths hub and category are `learn_paths.go` and `templates/paths.html`. The arc landing
  is `learn_arc.go`. The path landing is `learn_path.go` and `templates/path.html`. `coursepaths` keeps each path's
  description, goals, arc, and phase kinds, and each course's hours estimate, for these pages. The progress island hooks
  stay on these pages (`data-progress-slot`, `data-progress-control`, `data-course-progress`, `data-lesson-marker`, and
  the `reset-control` id). Design parity with the old app is measured by the design-parity harness. The per-class results
  and the open residuals are in `plans/in-progress/ayokoding-app-web/evidence/P6-Learn/`.
- `internal/content`, `internal/coursepaths`, `internal/tools/benchmark`, `internal/tools/calculator` — domain doubles.
- `internal/search` — the locale-scoped index. `build.go` `Build` indexes the content tree at startup, with the two tool
  pages in each locale; `search.go` answers the queries.
- `tests/bdd` — godog glue over `specs/apps/ayokoding/web/behaviours`.
- `tests/integration`, `tests/fixtures` — httptest suites and synthetic corpus.
- `assets/js` — browser progress, copy, and last-updated scripts, each unit-tested under Vitest (`test:unit:browser`).

## Corpus wording debt

Four canonical step texts still name the pre-Go stack (`Next.js build
artifact`, `LiveView event`, `Phoenix server`, `TypeScript and Elixir`); P1H
binds them to the Go+htmx equivalents and the landing unit rewords the corpus
per tech-docs/005. No production progress record ever leaves the browser.
