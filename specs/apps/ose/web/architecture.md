# OSE Web (Phoenix) — Architecture

The as-built system behind [`apps/ose-web`](../../../../apps/ose-web/README.md): one
Elixir OTP application serving server-rendered LiveView pages and an Absinthe GraphQL
API from the same Phoenix endpoint.

## Context

`ose-web` is the Elixir rewrite of [`ose-www`](../www/architecture.md). It serves
the same public content (mission landing page, about page, update posts, search, RSS,
sitemap, robots, health) with behaviour parity, over a different stack: Phoenix
LiveView pages instead of Next.js routes, Absinthe GraphQL instead of tRPC.

`apps/ose-www` (see [`ose-www` architecture](../www/architecture.md)) is unchanged and
remains the reference implementation.

## Containers

One container: the `ose-web` OTP release. The Phoenix endpoint serves LiveView pages,
the GraphQL API at `/api/graphql`, and the static artifacts (`/feed.xml`,
`/sitemap.xml`, `/robots.txt`, `/health`) from one process. There is no separate
backend container and no deployment; releases are built locally for E2E only.

## Hexagonal layout

Every bounded context under `lib/ose_web/<context>/` keeps the same four parts:

- `domain.ex` + `domain/` — pure functions and structs: front-matter parsing, page and
  excerpt rules, feed and sitemap rules. No files, no environment, no clock.
- `ports.ex` + `ports/` — behaviours the application needs (`Store`), plus the
  dispatch helpers. The facade depends on ports, never on adapters.
- `adapters.ex` + `adapters/` — the file-backed store (markdown under a content
  directory) and any future Postgres store behind the same port.
- `<context>.ex` — the application-service facade: the only module resolvers,
  LiveViews, and other contexts may call.

`use Boundary` with `type: :strict` on every context part rejects cross-context calls
at compile time. The web layer (`lib/ose_web_web/`: router, LiveViews, Absinthe
schema/types/resolvers, controllers for feed/sitemap/robots/health) depends only on
facades.

## Bounded contexts

| Context     | Facade            | Owns                                                           |
| ----------- | ----------------- | -------------------------------------------------------------- |
| `content`   | `OseWeb.Content`  | Page lookup by slug, update listing newest-first, draft gating |
| `search`    | `OseWeb.Search`   | Full-text search over loaded pages with limit                  |
| `site_meta` | `OseWeb.SiteMeta` | RSS feed, sitemap, robots.txt, canonical host rules            |

Health is a plug-level probe (`/health` returns `ok`); it owns no context.

## Configuration

| Variable                   | Meaning                                                                              | Default                       |
| -------------------------- | ------------------------------------------------------------------------------------ | ----------------------------- |
| `OSE_WEB_PORT`             | Listener port                                                                        | `3210`                        |
| `OSE_WEB_CONTENT_DIR`      | Directory of `about.md` + `updates/*.md`                                             | `priv/content`                |
| `OSE_WEB_SEARCH_DATA_PATH` | Reserved: external search index path (unused; search derives from the content store) | —                             |
| `OSE_WEB_SHOW_DRAFTS`      | `true` includes `draft: true` pages in listings                                      | unset (excluded)              |
| `OSE_WEB_SITE_URL`         | Canonical origin for feed, sitemap, robots, links                                    | `https://www.oseplatform.com` |

## Constraints

- Unit proof never touches the filesystem, environment, clock, or network: doubles
  implement `Store` in memory.
- Integration proof may use isolated local files (a temporary content directory),
  environment state, and child processes the suite starts. No external network.
- E2E proof observes the public boundary only: GraphQL over HTTP (`ose-web-be-e2e`)
  and LiveView pages in a real browser (`ose-web-fe-e2e`).
- `test:unit` hard-fails below 99% line coverage over `lib/`.
- No deployment target exists; `test:e2e` runs against a local server only.

## Related

- [Behaviours](./behaviours/README.md) — the scenarios this system proves.
- [`apps/ose-web/README.md`](../../../../apps/ose-web/README.md) — run, test, and
  coverage commands.
