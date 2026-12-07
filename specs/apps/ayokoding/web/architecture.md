# AyoKoding Go Web — Architecture Status

> **Audience**: Engineers, Technical Product/Project Managers
>
> **Plain-language summary**: The Go rewrite is implemented. This document records the current
> implementation boundary so readers can distinguish accepted behavior from architecture that
> still needs implementation.

## Current implemented boundary

`apps/ayokoding-web` is a Go module serving the bilingual site with the standard library
(`net/http`, `html/template`) plus htmx fragment endpoints. Content renders through goldmark
with bluemonday sanitization, course paths resolve through manifest adapters, shared tool data
reads neutral JSON directly, and browser-only progress never leaves the browser.

The working educational site is still
[`apps/ayokoding-www`](../../../../apps/ayokoding-www/README.md), with its implemented
[architecture](../www/architecture.md) and [behavior corpus](../www/behaviours/README.md).
Its Markdown, manifests, and public assets remain in their current locations. The rewrite
reads those sources in place and does not claim ownership of them or stop existing content work.

### Parity tools

`cmd/parity` is the entry and `internal/parity` holds the logic, both in `apps/ayokoding-web`. They
build the inventory of old-site URLs from a saved sitemap, the committed redirect export, and the old
route tree, and they request each inventory URL from the new app once to report its gaps. Only the
owner's command line runs them; the design-parity harness of the fe home is the only other caller, and it runs the pixel diff
(`pixel-diff`) by a spawn. The pixel diff compares the rows two screenshots share and reports a taller image's extra rows as
one full-width region; images of different widths are refused. Every file read, tree, write, and HTTP request goes through
`parity.Host`, and `OSHost` is the only operating-system wiring. Their behaviour is bound at Unit,
Integration, and E2E level by the [parity tools behaviours](./behaviours/parity-tools/README.md).

The same package holds the crawl gate, `CrawlInventory` and `CrawlSitemap`. Tests call it; no subcommand runs it. It requests every
inventory URL, every redirect source, and, for each catch-all redirect, its bare root and two real sub-paths, and it requests every
sitemap entry of the new site. It sends one attempt per address, no retry, and at most eight requests at once, and it follows
permanent redirects through the chain follower of `internal/web` (five hops at most). The `ayokoding-web-be-e2e` home runs the same
rules through its own TypeScript crawler, so the two share only the inventory file format; with `BASE_URL` set, that crawler sends GET
requests only. Two redirect starts that the old site also ended in a 404 are listed by name in both crawlers and fail if they ever reach 200.

```mermaid
%% Color palette: Blue #0173B2, Teal #029E73, Gray #808080. Text is white on blue and black on teal and gray.
flowchart LR
    accTitle: Parity tools development boundary
    accDescr: The repository owner runs the parity tools. The tools read the saved sitemap, the redirect export, and the route tree, and write the URL inventory. They also send one request per inventory URL to the new app on a local port.
    OWNER(["Repository owner"]) -->|runs the commands| PARITY[["Parity tools<br/>cmd/parity"]]
    HARNESS(["Parity harness<br/>fe e2e home"]) -->|spawns pixel-diff| PARITY
    PARITY -->|reads saved inputs| SOURCES[("Saved sitemap,<br/>redirect export,<br/>route tree")]
    PARITY -->|writes inventory| INVENTORY[("URL inventory<br/>JSON file")]
    PARITY -->|one request per URL| APP["ayokoding-web<br/>local port"]
    classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF
    classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
    classDef gray fill:#808080,stroke:#000000,color:#000000,stroke-width:2px
    class PARITY teal
    class SOURCES,INVENTORY gray
```

### Site origin and discovery

The launcher resolves one site origin: `--site-url`, then `AYOKODING_WEB_SITE_URL`, then `https://www.ayokoding.com`.
`internal/web/config.go` validates it as an absolute http or https origin with no path, query, fragment, or user
information, and an invalid value stops startup. `internal/web/discovery.go` builds the sitemap, the feed, and the robots
`Sitemap` line from that origin and from the content tree (`Visible`), so a page held only by the tree is listed. The
sitemap lists the index and tool routes, the course and path landings, and every visible page; it fails loudly with the
generic server error when it would exceed 50,000 URLs or 50 MB. Canonical and alternate links use the same origin.

### Production caching

`internal/web/cache.go` is the one writer of `Cache-Control` and `ETag`. Every handler names its response class and the
helper writes the policy: pages and discovery documents revalidate with a strong validator built from the server's
snapshot generation and the request target; the layout links each fingerprinted asset with a content-hash `?v=` query,
which is immutable for a year; a permanent redirect is cached for an hour; fragments, the generic 404 and 500 responses,
and every response of a fixture launch are `no-store`. The generation is fixed at process start, because the content
store loads once at start, so a restart changes every validator.

```mermaid
%% Color palette: Blue #0173B2, Teal #029E73, Gray #808080. Text is white on blue and black on teal and gray.
flowchart LR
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

The [rewrite plan](../../../../plans/done/2026-12-07__ayokoding-app-web/README.md) carries the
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
- [Current site architecture](../www/architecture.md) — implemented reference system.
