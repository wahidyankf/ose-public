# OSE Web (Phoenix) — Architecture

The as-built system behind [`apps/ose-web`](../../../../apps/ose-web/README.md): one
Elixir OTP application serving server-rendered LiveView pages and an Absinthe GraphQL
API from the same Phoenix endpoint in development and tests. The production release
omits the GraphQL route.

## Context

`ose-web` is the Elixir rewrite of [`ose-www`](../www/architecture.md). It serves
the same public content (mission landing page, about page, update posts, search, RSS,
sitemap, robots, health) with behaviour parity, over a different stack: Phoenix
LiveView pages instead of Next.js routes, Absinthe GraphQL instead of tRPC.

`apps/ose-www` (see [`ose-www` architecture](../www/architecture.md)) is unchanged and
remains the reference implementation until the cutover.

## Containers

One container: the `ose-web` OTP release, built with `MIX_ENV=prod mix release`
(the `ose-web` `release` target). The Phoenix endpoint serves the LiveView pages and the
static artifacts (`/feed.xml`, `/sitemap.xml`, `/robots.txt`, `/health`, `/readyz`) and
the `priv/static` assets. In the production release the GraphQL route is absent
(`graphql_enabled: false` at compile time); development, test, and e2e builds serve
`/api/graphql`. Deployment to a host is outside this corpus.

## Hexagonal layout

Every bounded context under `lib/ose_web/<context>/` keeps the same four parts:

- `domain.ex` + `domain/` — pure functions and structs: front-matter parsing, page and
  excerpt rules, heading anchors, feed and sitemap rules. No files, no environment, no clock.
- `ports.ex` + `ports/` — behaviours the application needs (`Store`), plus the
  dispatch helpers. The facade depends on ports, never on adapters.
- `adapters.ex` + `adapters/` — the file-backed store (markdown under a content
  directory), and the boot snapshot store that serves what was loaded at boot.
- `<context>.ex` — the application-service facade: the only module resolvers,
  LiveViews, and other contexts may call.

`use Boundary` with `type: :strict` on every context part rejects cross-context calls
at compile time. The web layer (`lib/ose_web_web/`: router, LiveViews, Absinthe
schema/types/resolvers, controllers, plugs) depends only on facades.

## Bounded contexts

| Context     | Facade            | Owns                                                                              |
| ----------- | ----------------- | --------------------------------------------------------------------------------- |
| `content`   | `OseWeb.Content`  | Page lookup by slug, update listing newest-first, draft gating, the boot snapshot |
| `search`    | `OseWeb.Search`   | Full-text search over loaded pages with limit                                     |
| `site_meta` | `OseWeb.SiteMeta` | RSS feed, sitemap with last-modified dates, robots.txt, canonical host rules      |

Health is a plug-level probe: `/health` is liveness (always `ok`), `/readyz` is readiness
(200 once the snapshot has the about page and at least one update, 503 until then).

## Runtime

- **Content loads once at boot.** The application start loads the configured content
  directory into a snapshot published in `:persistent_term`. Production and e2e serve every
  page, listing, feed, sitemap, and search from that snapshot; the directory is not read
  again until the next start. Test builds keep the per-call file store so integration tests
  can point at temporary directories.
- **Section files are not content.** A file whose name starts with `_` (for example
  `updates/_index.md`) is never listed or served as an update.
- **Security headers on every response.** An endpoint-level plug sets the six headers of the
  ayokoding-web set. The script policy is `script-src 'self'`, because the mermaid script is
  self-hosted from `priv/static/js`; the style policy keeps `'unsafe-inline'` for diagram styles.
- **Canonical URLs are bare.** A GET for a path with a trailing slash redirects with 301 to the
  bare path, the query string kept. Every page carries `<link rel="canonical">` for its bare
  URL. The sitemap and the feed publish bare URLs.
- **Cache lifetimes.** The feed, sitemap, robots, and static assets send `public, max-age=3600`.
- **Graceful shutdown.** The HTTP listener drains in-flight requests for 15 seconds before it
  closes (`thousand_island_options.shutdown_timeout`).

## Configuration

| Variable                   | Meaning                                                                                        | Default                       |
| -------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------- |
| `OSE_WEB_PORT`             | Listener port; an integer from 1 to 65535, validated at production boot                        | `3210`                        |
| `OSE_WEB_CONTENT_DIR`      | Directory of `about.md` + `updates/*.md`, read at boot in production and e2e                   | `priv/content`                |
| `OSE_WEB_SEARCH_DATA_PATH` | Reserved: external search index path (unused; search derives from the content store)           | —                             |
| `OSE_WEB_SHOW_DRAFTS`      | `true` includes `draft: true` pages in listings                                                | unset (excluded)              |
| `OSE_WEB_SITE_URL`         | Canonical origin: an absolute http or https origin with no path, query, fragment, or user info | `https://www.oseplatform.com` |
| `SECRET_KEY_BASE`          | Production only, required, at least 64 characters; read at boot, never at compile time         | —                             |

Production settings are read in `config/runtime.exs` through `OseWeb.RuntimeSettings`. A
violated rule stops the boot with a named error (for example `OSE_WEB_PORT must be an integer
from 1 to 65535`).

## Constraints

- Unit proof never touches the filesystem, environment, clock, or network: doubles
  implement `Store` in memory, and the pure rules take their inputs as arguments.
- Integration proof may use isolated local files (a temporary content directory),
  environment state, and child processes the suite starts. No external network.
- E2E proof observes the public boundary only: GraphQL over HTTP (`ose-web-be-e2e`, development
  build) and LiveView pages in a real browser (`ose-web-fe-e2e`).
- `test:unit` hard-fails below 99% line coverage over `lib/`.
- **Cutover gate.** `apps/ose-web/scripts/release-gate.sh` builds the production release, boots
  it with the fixture content and a throwaway secret, checks that `/api/graphql` answers 404,
  and runs the backend e2e suite against it through `WEB_BASE_URL`. Scenarios tagged
  `@graphql` are excluded there because the release has no GraphQL route.

## Related

- [Behaviours](./behaviours/README.md) — the scenarios this system proves.
- [`apps/ose-web/README.md`](../../../../apps/ose-web/README.md) — run, test, release, and coverage commands.
