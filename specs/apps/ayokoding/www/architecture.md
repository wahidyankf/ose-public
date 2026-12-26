# AyoKoding Go Web — Architecture Status

> **Audience**: Engineers, Technical Product/Project Managers
>
> **Plain-language summary**: The Go rewrite is implemented. This document records the current
> implementation boundary so readers can distinguish accepted behavior from architecture that
> still needs implementation.

## Current implemented boundary

`apps/ayokoding-www` is a Go module serving the bilingual site with the standard library
(`net/http`, `html/template`) plus htmx fragment endpoints. Content renders through goldmark
with bluemonday sanitization, course paths resolve through manifest adapters, shared tool data
reads neutral JSON directly, and browser-only progress never leaves the browser.

The earlier Next.js site is removed. The app reads its Markdown, manifests and public assets from
`apps/ayokoding-www/content` and `apps/ayokoding-www/manifests`, inside its own module.

### Hexagonal layers

The module follows a hexagonal layout with a light domain model. Each package under `cmd` and `internal`
belongs to one layer, and dependencies point inward. It applies the repository's
[Hexagonal Architecture](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/pattern/hexagonal-architecture.md) pattern with two
departures: a light domain model without bounded contexts, and outbound adapters under `adapters/out` rather than an
Infrastructure layer.

| Layer             | Packages                                                                              | May import                                    |
| ----------------- | ------------------------------------------------------------------------------------- | --------------------------------------------- |
| Domain            | `internal/domain`: benchmark, calculator, content, coursepaths, redirect, search      | other domain packages, pure standard packages |
| Application       | `internal/application`: benchmarkpage, calculatorpage, parity                         | domain, application, `io/fs`                  |
| Inbound adapters  | `internal/adapters/in`: web, paritycli                                                | domain, application, libraries                |
| Outbound adapters | `internal/adapters/out`: corpus, manifestfs, shareddata, tooldata, httpfetch, fixture | domain, application, libraries                |
| Wiring            | `internal/wiring`                                                                     | every layer above                             |
| Commands          | `cmd/ayokoding-www`, `cmd/parity`                                                     | inbound adapters, wiring                      |

- The domain does no I/O. It imports no process, disk, network, logging, or runtime package, not even `io/fs`,
  and no third-party module.
- An application use case also does no I/O of its own. It reads files only through `io/fs`, the read-only
  file-system port, and imports no third-party module.
- Adapters hold the libraries: goldmark, chroma, bluemonday, and the YAML front-matter parser all live in `corpus`.
  The other readers use only the standard library; `manifestfs` decodes its JSON with `encoding/json`.
- `internal/wiring` is the composition root. It snapshots the process environment (`OSEnvironment`) and builds
  the served `Deps` and the parity host from the adapters.
- A further departure from the design: config and corpus-root resolution (`ResolveConfig`, `ResolveCorpus`) and the
  canned fixture builder (`FixtureDeps`) stay in `internal/adapters/in/web`. They read only the injected
  `Environment` and `Sources` seams, never process state. The handler tests in that package build their servers
  from `FixtureDeps`, and they cannot import `internal/wiring`, which imports `web`.
- Test support under `tests` may import any layer. No production package imports test support or a command.

`tests/architecture` holds the rule (`LayerOf`, `Violations`) and its unit tests.
`tests/integration/architecture_test.go` parses the imports of every production package and fails on a
breach, or on a package that fits no layer. The `depguard` rules in `.golangci.yml` repeat the rule so an
editor flags a breach as it is typed; `tests/architecture` stays the authority.

```mermaid
%% Color palette: Blue #0173B2, Teal #029E73, Gray #808080. Text is white on blue and black on teal and gray.
flowchart TD
    accTitle: Hexagonal layers of the Go web app
    accDescr: The commands use the inbound adapters and the wiring. The wiring composes the inbound and outbound adapters. Both kinds of adapter depend on the application and the domain, and the application depends on the domain. The domain depends on nothing outside itself.
    CMD[["Commands"]] --> IN["Inbound adapters"]
    CMD --> WIRE[["Wiring"]]
    WIRE --> IN
    WIRE --> OUT["Outbound adapters"]
    IN --> APP["Application"]
    OUT --> APP
    IN --> DOM[("Domain")]
    OUT --> DOM
    APP --> DOM
    classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
    classDef gray fill:#808080,stroke:#000000,color:#000000,stroke-width:2px
    class CMD,WIRE teal
    class DOM gray
```

### Lint policy

`.golangci.yml` runs every golangci-lint linter on production and test code, apart from a short list it disables
with a reason for each. `nolintlint` requires a linter name and a reason on every `//nolint` comment, and each
exclusion names its paths and says why. The `lint` target runs the formatter check, golangci-lint, NilAway, `shfmt`
over `scripts`, and oxlint over `assets/js`.
`govulncheck` is a module tool, and the `go-vulncheck` gate of the pull-request surface runs it over the module on every
pull request, as the [gate inventory](../../../../docs/reference/gate-inventory.md) records.

### Parity tools

`cmd/parity` is the entry, `internal/adapters/in/paritycli` parses its command line, and
`internal/application/parity` holds the use cases, all in `apps/ayokoding-www`. They
build the inventory of old-site URLs from a saved sitemap, the committed redirect export, and the old
route tree, and they request each inventory URL from the new app once to report its gaps. Only the
owner's command line runs them. The pixel diff compares the rows two screenshots share and reports a taller image's extra rows as
one full-width region; images of different widths are refused. Every file read, tree, write, and HTTP request goes through
`paritycli.Host`, and `wiring.ParityHost` is the only operating-system wiring. Their behaviour is bound at Unit,
Integration, and E2E level by the [parity tools behaviours](./behaviours/parity-tools/README.md).

`internal/application/parity/crawl.go` holds the crawl gate, `CrawlInventory` and `CrawlSitemap`. Tests call it; no subcommand runs it. It requests every
inventory URL, every redirect source, and, for each catch-all redirect, its bare root and two real sub-paths, and it requests every
sitemap entry of the new site. It sends one attempt per address, no retry, and at most eight requests at once, and it follows
permanent redirects through the chain follower of `internal/domain/redirect` (five hops at most). The `ayokoding-www-be-e2e` home runs the same
rules through its own TypeScript crawler, so the two share only the inventory file format; with `BASE_URL` set, that crawler sends GET
requests only. Two redirect starts that the old site also ended in a 404 are listed by name in both crawlers and fail if they ever reach 200.

```mermaid
%% Color palette: Blue #0173B2, Teal #029E73, Gray #808080. Text is white on blue and black on teal and gray.
flowchart TD
    accTitle: Parity tools development boundary
    accDescr: The repository owner runs the parity tools. The tools read the saved sitemap, the redirect export, and the route tree, and write the URL inventory. They also send one request per inventory URL to the new app on a local port.
    OWNER(["Repository owner"]) -->|runs the commands| PARITY[["Parity tools<br/>cmd/parity"]]
    HARNESS(["Parity harness<br/>fe e2e home"]) -->|spawns pixel-diff| PARITY
    PARITY -->|reads saved inputs| SOURCES[("Saved sitemap,<br/>redirect export,<br/>route tree")]
    PARITY -->|writes inventory| INVENTORY[("URL inventory<br/>JSON file")]
    PARITY -->|one request per URL| APP["ayokoding-www<br/>local port"]
    classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
    classDef gray fill:#808080,stroke:#000000,color:#000000,stroke-width:2px
    class PARITY teal
    class SOURCES,INVENTORY gray
```

### Site origin and discovery

The launcher resolves one site origin: `--site-url`, then `AYOKODING_WEB_SITE_URL`, then `https://www.ayokoding.com`.
`internal/adapters/in/web/config.go` validates it as an absolute http or https origin with no path, query, fragment, or user
information, and an invalid value stops startup. `internal/adapters/in/web/discovery.go` builds the sitemap, the feed, and the robots
`Sitemap` line from that origin and from the content tree (`Visible`), so a page held only by the tree is listed. The
sitemap lists the index and tool routes, the course and path landings, and every visible page; it fails loudly with the
generic server error when it would exceed 50,000 URLs or 50 MB. Canonical and alternate links use the same origin.

### Production caching

`internal/adapters/in/web/cache.go` is the one writer of `Cache-Control` and `ETag`. Every handler names its response class and the
helper writes the policy: pages and discovery documents revalidate with a strong validator built from the server's
snapshot generation and the request target; the layout links each fingerprinted asset with a content-hash `?v=` query,
which is immutable for a year; a permanent redirect is cached for an hour; fragments, the generic 404 and 500 responses,
and every response of a fixture launch are `no-store`. The generation is fixed at process start, because the content
store loads once at start, so a restart changes every validator.

```mermaid
%% Color palette: Blue #0173B2, Teal #029E73, Gray #808080. Text is white on blue and black on teal and gray.
flowchart TD
    accTitle: Site origin and discovery boundary
    accDescr: The launcher reads the site origin from a flag or environment variable, or uses the public default. The server builds the sitemap, feed, robots sitemap line, and canonical links from that origin and the content tree. A crawler or a reader receives those documents.
    OWNER(["Operator or test"]) -->|sets origin| LAUNCH[["Launcher<br/>ResolveConfig"]]
    LAUNCH -->|validated origin| SERVER["Discovery documents"]
    TREE[("Content tree<br/>Visible pages")] -->|pages and dates| SERVER
    SERVER -->|absolute URLs| CRAWLER(["Crawler"])
    classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
    classDef gray fill:#808080,stroke:#000000,color:#000000,stroke-width:2px
    class LAUNCH teal
    class TREE gray
```

## Design location

The [rewrite plan](https://github.com/wahidyankf/ose-public/blob/96ce3b6fdc27a061089357314510db52be2e3ec1/plans/done/2026-12-07__ayokoding-app-web/README.md) carries the
accepted Go components, interfaces, dependency choices, diagrams, local commands, and recovery
steps. The [behaviors](./behaviours/README.md) in this corpus are the accepted outcomes that
implementation proves through godog, Vitest, and Playwright adapters.

## Update obligation during implementation

In the same delivery unit that introduces a working component, replace the corresponding absence
statement with evidence from its actual source and configuration. Describe its system boundary,
runtime containers, and internal components with accessible C4 diagrams, which show a system
from its surrounding users down to its internal parts. Record actual module responsibilities,
shared-source paths, Go handler and browser-only state boundaries, test ownership, and local ports.

Keep future components in the plan until they exist. Do not describe deployment architecture in
this corpus while deployment remains outside the rewrite's scope.

## Related

- [Owner index](./README.md) — status, scope, and proof ownership.
