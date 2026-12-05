# OSE Web (Phoenix)

Elixir Phoenix LiveView + GraphQL (Absinthe) rewrite of the OSE platform public
site, keeping behaviour parity with [`ose-www`](../ose-www/README.md). One OTP
application serves server-rendered LiveView pages and the GraphQL API at
`/api/graphql` from a single Phoenix endpoint. There is no separate backend
container and no deployment; `apps/ose-www` stays the reference implementation.

## Architecture

Hexagonal + DDD per bounded context under `lib/ose_web/`:

- `content` — pages and update posts from markdown (`OseWeb.Content` facade)
- `search` — full-text search over published pages (`OseWeb.Search` facade)
- `site_meta` — RSS feed, sitemap, robots (`OseWeb.SiteMeta` facade)

Each context splits `domain/` (pure) + `ports/` (behaviours) + `adapters/`
(file-backed store; Postgres later behind the same port). Resolvers, LiveViews,
and controllers call facades only; `Boundary` strict rejects cross-context
calls at compile time.

The corpus lives at `specs/apps/ose/web/`; see
[`specs/apps/ose/web/architecture.md`](../../specs/apps/ose/web/architecture.md).
Two dedicated E2E projects implement it: `ose-web-be-e2e` (GraphQL HTTP) and
`ose-web-fe-e2e` (LiveView browser).

## Run

```bash
npx nx run ose-web:install    # mix deps.get
npx nx run ose-web:dev        # Phoenix server on OSE_WEB_PORT (default 3210)
```

Environment: `OSE_WEB_PORT`, `OSE_WEB_CONTENT_DIR` (default `priv/content`),
`OSE_WEB_SHOW_DRAFTS`, `OSE_WEB_SITE_URL`. Copy `.env.example` to `.env.local`
for local overrides.

## Test

TDD/BDD: Gherkin first (`specs/apps/ose/web/behaviours/`), failing ExUnit
adapter, then production code. Every scenario binds at unit
(`test/unit/*_test.exs` with `# @scenario`) and integration
(`test/integration/*_test.exs`); E2E binds in the two e2e homes.

```bash
npx nx run ose-web:test:unit         # ExUnit unit layer, hard-fails below 99% lines
npx nx run ose-web:test:integration  # file adapter, env wiring, LiveView renders
npx nx run ose-web:test:quick        # typecheck + lint + unit + static behaviour coverage
```

`test:unit` enforces the 99% line floor over `lib/` through ExUnit cover
(`test_coverage` in `mix.exs`). Excluded from the denominator with reasons:
`OseWebWeb.Endpoint`, `OseWebWeb.Router` (macro-generated dispatch with no
branching logic), `OseWebWeb.Layouts` (static markup), and `OseWeb.Test.*`
(test scaffolding, never production code).

## Targets

No-op-free target set: `install`, `typecheck` (`mix compile --warnings-as-errors`),
`lint` (`mix format --check-formatted` + `mix credo --strict`), `build`
(`MIX_ENV=prod mix compile` sanity), `test:unit`, `test:integration`,
`test:behaviour:coverage` (shared static check), `test:quick`. No deploy
target exists; E2E runs only against a local server.
