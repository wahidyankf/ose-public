# OSE Web (Phoenix)

Elixir Phoenix LiveView + GraphQL (Absinthe) implementation of the OSE platform public
site, the one implementation of `www.oseplatform.com`. It replaced the old Next.js site
`ose-www`, which is retired; its source stays in git history at commit `8b1a113c4`. One OTP
application serves server-rendered LiveView pages from one Phoenix endpoint, and the
GraphQL API at `/api/graphql` in development, test, and e2e builds. The production
release omits GraphQL.

## Architecture

Hexagonal + DDD per bounded context under `lib/ose_web/`:

- `content` — pages and update posts from markdown (`OseWeb.Content` facade), compiled
  into the build as a snapshot
- `search` — full-text search over published pages (`OseWeb.Search` facade)
- `site_meta` — RSS feed, sitemap, robots (`OseWeb.SiteMeta` facade)

Each context splits `domain/` (pure) + `ports/` (behaviours, including the snapshot
port) + `adapters/` (file store, build-time snapshot, and snapshot store). Resolvers, LiveViews, and
controllers call facades only, and each facade publishes the port and domain types it
exposes (`OseWeb.Content.page()`, `OseWeb.Search.source()`). `Boundary` is strict on the
root, the web layer, and every context part, so an unlisted dependency fails the compile.
`test/architecture/layering_test.exs` reads every production file and fails on a reference
a layer may not make.

The web layer adds plugs for the security headers, the trailing-slash redirect, and the
cache lifetime, plus the health and readiness probes (`/health`, `/readyz`).

The corpus lives at `specs/apps/ose/www/`; see
[`specs/apps/ose/www/architecture.md`](../../specs/apps/ose/www/architecture.md).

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
pnpm exec nx run ose-www:install    # mix deps.get
pnpm exec nx run ose-www:dev        # Phoenix server on OSE_WEB_PORT (default 3210)
```

The site content is `priv/content`, compiled into every build: a change to a content file takes
effect on the next compile (in development, on the next request). It is not read from the
environment, so the running release needs no content directory.

Environment (see `.env.example`): `OSE_WEB_PORT`, `OSE_WEB_SHOW_DRAFTS`, `OSE_WEB_SITE_URL`. Production also needs
`SECRET_KEY_BASE` (at least 64 characters). Production settings are read in
`config/runtime.exs`; a violated rule stops the boot with a named error.

## Release

```bash
pnpm exec nx run ose-www:release:build    # MIX_ENV=prod mix release --overwrite
```

The release is written to `apps/ose-www/_build/prod/rel/ose_web/`; `bin/ose_web start` runs it.

The image build passes the commit it builds from as the `OSE_WEB_REVISION` build argument
(`apps/ose-www/Dockerfile`), and `config/config.exs` bakes it into the release at compile time. Both answers of
`GET /readyz`, ready and unavailable, then carry that commit in the `x-ose-web-revision` header. A build with no commit,
such as a local run or a test, sends no such header.

## Cutover gate

```bash
bash apps/ose-www/scripts/release-gate.sh
# or: pnpm exec nx run ose-www-be-e2e:test:release-gate
```

The script builds the release, starts it on `OSE_WEB_GATE_PORT` (default 3230) with the
fixture content and a throwaway `SECRET_KEY_BASE`, checks that `/api/graphql` answers 404,
runs `ose-www-be-e2e` against it through `WEB_BASE_URL` with `OSE_WEB_RELEASE_GATE=1` (which
excludes the `@graphql` scenarios), and stops the release.

## Test

TDD/BDD: Gherkin first (`specs/apps/ose/www/behaviours/`), failing step
definitions, then production code. ExBdd runs the scenarios at the unit and integration levels. Each level's
`behaviour_scenarios_test.exs` holds the `# @scenario` bindings, and its steps live in `test/<level>/behaviour/steps/`.
E2E binds in the two e2e homes.

```bash
pnpm exec nx run ose-www:test:unit         # ExUnit unit layer, hard-fails below 99% lines
pnpm exec nx run ose-www:test:integration  # file adapter, env wiring, config, LiveView renders
pnpm exec nx run ose-www:test:architecture # layering rules over lib/, source-level
pnpm exec nx run ose-www:test:quick        # typecheck + lint + unit + architecture + static behaviour coverage
pnpm exec nx run ose-www-be-e2e:test:e2e   # backend corpus over HTTP (development build)
pnpm exec nx run ose-www-fe-e2e:test:e2e   # full corpus in a browser (development build)
```

`test:unit` enforces the 99% line floor over `lib/` through ExUnit cover
(`test_coverage` in `mix.exs`). Excluded from the denominator with reasons:
`OseWebWeb.Endpoint`, `OseWebWeb.Router` (macro-generated dispatch), `OseWebWeb.Layouts`
(static markup), and `OseWeb.Test.*` (test scaffolding, never production code).

## Targets

No-op-free target set: `install`, `typecheck` (`mix compile --warnings-as-errors` and
`MIX_ENV=test mix dialyzer`), `lint`, `build` (`MIX_ENV=prod mix compile` sanity), `release`
(`MIX_ENV=prod mix release`), `test:unit`, `test:architecture`, `test:integration`,
`test:behaviour:coverage` (shared static check), `test:quick`, and
`sobelow` (uncached static security scan run with `--skip`, so the
reasoned waivers in the code are honoured). There is no deploy target:
moving the release to a host is a separate delivery unit.

`lint` runs `mix format --check-formatted`, `mix credo --strict` (with `Specs`, `UnsafeToAtom`,
`LeakyEnvironment`, and `MixEnv` enabled), `mix deps.unlock --check-unused`, `mix hex.audit`,
`mix deps.audit` (one reasoned ignore, see below), and oxlint over `priv/static/js` at `--deny-warnings`. Dialyzer runs with
`unmatched_returns` and `error_handling`, in the test environment so test support is analysed too.

Waivers, each reasoned where it applies:

- `priv/static/js/mermaid.min.js` and `priv/vendor/**` are out of oxlint scope: vendored
  third-party minified code, pinned by `priv/vendor/mermaid/VERSION`.
- Unit tests are hermetic except for named environment, configuration, and file calls in
  `test/unit/defaults_test.exs`, `adapter_shaping_test.exs`, and `content_pages_test.exs`. The architecture
  test lists each one with its reason and fails when a waiver stops matching.
- The test-support boundary (`OseWeb.Test`) declares `check: [in: false, out: false]`: doubles
  and fixtures are test scaffolding, outside the production boundary check.
- HEEx formatting is not applied. The LiveView HTML formatter reflows whitespace inside rendered
  templates (for example, inside `script` elements), which changes the served HTML bytes, and
  the HTTP contract stays byte-identical. Enabling it is an owner decision.

## Dependency advisories

`mix deps.audit` runs in `lint` with one reasoned ignore: `--ignore-advisory-ids GHSA-52mm-h59v-f3c7`, and `mix hex.audit` ignores the same advisory as `EEF-CVE-2026-48591` in `mix.exs`
(earmark 1.4.50, stored XSS, no patched release). The waiver, its input check, and its follow-up (replace
earmark) are recorded in [the security waiver register](../../docs/reference/security-waivers.md).

`hpax` was upgraded from 1.1.0 to 1.1.1, which fixes three advisories. 1.1.1 was published 2026-12-11, so an
age waiver applies until 2026-12-25 (owner rule: 14 days). Owner decision, 2026-12-12: the rule departs from the
60-day floor in the dependency-bump policy. Both waivers are recorded in the same register.
