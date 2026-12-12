# OSE Web (Phoenix)

Elixir Phoenix LiveView + GraphQL (Absinthe) implementation of the OSE platform public
site, the one implementation of `www.oseplatform.com`. It replaced the old Next.js site
`ose-www`, which is retired; its source stays in git history at commit `8b1a113c4`. One OTP
application serves server-rendered LiveView pages from one Phoenix endpoint, and the
GraphQL API at `/api/graphql` in development, test, and e2e builds. The production
release omits GraphQL.

## Architecture

Hexagonal + DDD per bounded context under `lib/ose_web/`:

- `content` — pages and update posts from markdown (`OseWeb.Content` facade), loaded
  once at boot into a snapshot
- `search` — full-text search over published pages (`OseWeb.Search` facade)
- `site_meta` — RSS feed, sitemap, robots (`OseWeb.SiteMeta` facade)

Each context splits `domain/` (pure) + `ports/` (behaviours) + `adapters/`
(file store and boot snapshot store). Resolvers, LiveViews, and controllers call facades
only; `Boundary` strict rejects cross-context calls at compile time.

The web layer adds plugs for the security headers, the trailing-slash redirect, and the
cache lifetime, plus the health and readiness probes (`/health`, `/readyz`).

The corpus lives at `specs/apps/ose/web/`; see
[`specs/apps/ose/web/architecture.md`](../../specs/apps/ose/web/architecture.md).

## Content

- `priv/content/` is the shipped corpus: `about.md` and `updates/*.md` (carried over from
  the retired `ose-www` site). Files whose names start with `_` (such as `updates/_index.md`) are
  never published.
- `tests/e2e-fixtures/content/` is the fixture corpus both e2e homes assert against. It
  carries a fixture `_index.md` so the section-file rule is checked over the public boundary.
- `priv/static/` holds the update image, the favicons, `css/site.css`, the self-hosted
  mermaid script (`js/mermaid.min.js`, MIT, version and source in `priv/vendor/mermaid/VERSION`),
  and `js/mermaid-init.js`, which renders the diagrams without an inline script.

## Run

```bash
npx nx run ose-web:install    # mix deps.get
npx nx run ose-web:dev        # Phoenix server on OSE_WEB_PORT (default 3210)
```

Environment (see `.env.example`): `OSE_WEB_PORT`, `OSE_WEB_CONTENT_DIR` (default
`priv/content`), `OSE_WEB_SHOW_DRAFTS`, `OSE_WEB_SITE_URL`. Production also needs
`SECRET_KEY_BASE` (at least 64 characters). Production settings are read in
`config/runtime.exs`; a violated rule stops the boot with a named error.

## Release

```bash
npx nx run ose-web:release    # MIX_ENV=prod mix release --overwrite
```

The release is written to `apps/ose-web/_build/prod/rel/ose_web/`; `bin/ose_web start` runs it.

## Cutover gate

```bash
bash apps/ose-web/scripts/release-gate.sh
# or: npx nx run ose-web-be-e2e:test:release-gate
```

The script builds the release, starts it on `OSE_WEB_GATE_PORT` (default 3230) with the
fixture content and a throwaway `SECRET_KEY_BASE`, checks that `/api/graphql` answers 404,
runs `ose-web-be-e2e` against it through `WEB_BASE_URL` with `OSE_WEB_RELEASE_GATE=1` (which
excludes the `@graphql` scenarios), and stops the release.

## Test

TDD/BDD: Gherkin first (`specs/apps/ose/web/behaviours/`), failing ExUnit
adapter, then production code. Every scenario binds at unit
(`test/unit/*_test.exs` with `# @scenario`) and integration
(`test/integration/*_test.exs`); E2E binds in the two e2e homes.

```bash
npx nx run ose-web:test:unit         # ExUnit unit layer, hard-fails below 99% lines
npx nx run ose-web:test:integration  # file adapter, env wiring, config, LiveView renders
npx nx run ose-web:test:quick        # typecheck + lint + unit + static behaviour coverage
npx nx run ose-web-be-e2e:test:e2e   # backend corpus over HTTP (development build)
npx nx run ose-web-fe-e2e:test:e2e   # full corpus in a browser (development build)
```

`test:unit` enforces the 99% line floor over `lib/` through ExUnit cover
(`test_coverage` in `mix.exs`). Excluded from the denominator with reasons:
`OseWebWeb.Endpoint`, `OseWebWeb.Router` (macro-generated dispatch), `OseWebWeb.Layouts`
(static markup), and `OseWeb.Test.*` (test scaffolding, never production code).

## Targets

No-op-free target set: `install`, `typecheck` (`mix compile --warnings-as-errors`),
`lint` (`mix format --check-formatted` + `mix credo --strict`), `build`
(`MIX_ENV=prod mix compile` sanity), `release` (`MIX_ENV=prod mix release`), `test:unit`,
`test:integration`, `test:behaviour:coverage` (shared static check), `test:quick`. There is no
deploy target: moving the release to a host is a separate delivery unit.

## Known advisories

`mix deps` reports advisories for the pinned `phoenix`, `phoenix_live_view`, and `earmark`
versions (see `mix.lock`). Upgrading them is a separate change; it is listed for the owner.
