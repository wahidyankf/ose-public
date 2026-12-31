# OSE Web (Phoenix) — Architecture

The as-built system behind [`apps/ose-www`](../../../../apps/ose-www/README.md): one
Elixir OTP application serving server-rendered LiveView pages and an Absinthe GraphQL
API from the same Phoenix endpoint in development and tests. The production release
omits the GraphQL route.

## Context

`ose-www` is the one implementation of the OSE public site. It serves the public content
(mission landing page, about page, update posts, search, RSS, sitemap, robots, health) with
Phoenix LiveView pages and an Absinthe GraphQL API. It replaced the Next.js site `ose-www`
(Next.js routes, tRPC), which is retired; that site and its specifications stay in git
history at commit `8b1a113c4`.

## Containers

One container: the `ose-www` OTP release, built with `MIX_ENV=prod mix release`
(the `ose-www` `release` target). The Phoenix endpoint serves the LiveView pages and the
static artifacts (`/feed.xml`, `/sitemap.xml`, `/robots.txt`, `/health`, `/readyz`) and
the `priv/static` assets. In the production release the GraphQL route is absent
(`graphql_enabled: false` at compile time); development, test, and e2e builds serve
`/api/graphql`. Deployment to a host is outside this corpus.

## Hexagonal layout

Every bounded context under `lib/ose_web/<context>/` keeps the same four parts:

- `domain.ex` + `domain/` — pure functions and structs: front-matter parsing, page and
  excerpt rules, heading anchors, feed and sitemap rules. No files, no environment, no clock.
- `ports.ex` + `ports/` — behaviours the application needs: `Store` for pages and
  updates, and `Snapshot` for the served snapshot. The facade depends on ports, and the
  adapter behind each port is chosen by configuration.
- `adapters.ex` + `adapters/` — the file-backed store (markdown under a content
  directory), the build-time snapshot that reads that directory while the build compiles,
  and the snapshot store that serves it.
- `<context>.ex` — the application-service facade: the only module resolvers,
  LiveViews, and other contexts may call. It publishes the port and domain types its
  callers name, so the web layer never names a port or domain module.

The web layer (`lib/ose_web_web/`) reaches a context only through its facade. `Boundary`
is strict on the root, the web layer, and each context part, and
`test/architecture/layering_test.exs` checks every production file against the same rules.
Known gap: the build-time snapshot adapter reads through the file adapter module directly, an
adapter-to-adapter reference the architecture test does not yet forbid.

`use Boundary` with `type: :strict` on every context part rejects cross-context calls
at compile time. The web layer (`lib/ose_web_web/`: router, LiveViews, Absinthe
schema/types/resolvers, controllers, plugs) depends only on facades.

## Bounded contexts

| Context     | Facade            | Owns                                                                                |
| ----------- | ----------------- | ----------------------------------------------------------------------------------- |
| `content`   | `OseWeb.Content`  | Page lookup by slug, update listing newest-first, draft gating, the served snapshot |
| `search`    | `OseWeb.Search`   | Full-text search over loaded pages with limit                                       |
| `site_meta` | `OseWeb.SiteMeta` | RSS feed, sitemap with last-modified dates, robots.txt, canonical host rules        |

Health is a plug-level probe: `/health` is liveness (always `ok`), `/readyz` is readiness
(200 once the snapshot has the about page and at least one update, 503 until then). Both readiness answers carry the
commit the image was built from in `x-ose-web-revision`, when the build set `OSE_WEB_REVISION`.

## Runtime

- **Content is compiled into the build.** `OseWeb.Content.Adapters.CompiledSnapshot` reads the
  content directory (`priv/content`, or the fixture corpus in the e2e and gate builds) while the
  build compiles, and embeds the snapshot. Every page, listing, feed, sitemap, and search reads
  that snapshot, so a running release reads no content file and needs no source tree. Each file
  and directory under the content directory is a recompile trigger, so a development server picks
  up an edit on the next compile. Tests publish a snapshot built from their own temporary
  directory, and restore the compiled one afterwards.
- **Section files are not content.** A file whose name starts with `_` (for example
  `updates/_index.md`) is never listed or served as an update.
- **Security headers on every response.** An endpoint-level plug sets the six headers of the
  ayokoding-www set. The script policy is `script-src 'self'`, because the mermaid script is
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
- E2E proof observes the public boundary only: GraphQL over HTTP (`ose-www-be-e2e`, development
  build) and LiveView pages in a real browser (`ose-www-fe-e2e`).
- `test:unit` hard-fails below 99% line coverage over `lib/`.
- `test:architecture` checks the layer rules over `lib/` and keeps `test/unit` hermetic, with
  named, reasoned waivers that fail once they stop matching.
- **Cutover gate.** `apps/ose-www/scripts/release-gate.sh` builds the gate release (`MIX_ENV=gate`),
  boots it with a throwaway secret, checks that `/api/graphql` answers 404,
  and runs the backend e2e suite against it through `WEB_BASE_URL`. Scenarios tagged
  `@graphql` are excluded there because the release has no GraphQL route. The gate is built with
  `MIX_ENV=gate`, which is production settings over the fixture corpus.

## Related

- [Behaviours](./behaviours/README.md) — the scenarios this system proves.
- [`apps/ose-www/README.md`](../../../../apps/ose-www/README.md) — run, test, release, and coverage commands.
