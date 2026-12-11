# parity

The use cases of the parity tools that `cmd/parity` runs: the URL inventory of the old ayokoding site, the gap report
against the new app, and the pixel diff of two screenshots. The package does no I/O of its own: a route tree arrives as an
`fs.FS`, and each request goes through a fetch function the caller passes in, so unit tests run over in-memory doubles.
The command line lives in `internal/adapters/in/paritycli` (`Host` and `Run`, the subcommand dispatch with its exit
codes: 2 for usage, 1 for unreadable or malformed input), the no-follow HTTP probe in `internal/adapters/out/httpfetch`,
and the operating-system host in `internal/wiring` (`ParityHost`).

## Files

- `inventory.go` — `BuildInventory` (sitemap paths, the redirect export, and route patterns, sorted and deduplicated, with
  no host) and `RoutePatterns` (locale roots expand to `en` and `id`; the tRPC transport and dynamic segments are left out).
- `crawl.go` — `CrawlInventory` and `CrawlSitemap`, which request each start once, with no retries and at most eight in
  flight (`MaxCrawlConcurrency`), and report each start that is not compatible. A plain URL must reach 200 within five
  permanent redirects; a redirect row must answer 308 to its location; a pattern adds its bare root and up to two sampled
  URLs. `KnownOldSiteDeadEnds` is the allowlist: a listed redirect start may end 404 at its recorded final address when its
  first hop is correct, and a listed start that now reaches 200 fails as stale. `ParseInventory` is the one decoder of the
  committed inventory. The redirect-chain walk itself is `FollowRedirectChain` in `internal/domain/redirect`.
- `gapreport.go` — `Reply` (one request's status and redirect target), `GapReport` (one request per URL, classified by
  status only) and `RenderGapReport` (markdown with counts, one row per URL, and one row per cause group).
- `pixeldiff.go` — `PixelDiff`, which decodes two PNG images with the standard `image/png` package, marks each pixel whose
  channels differ by more than the tolerance (8-bit steps), and returns the differing share and the bounding box of each
  4-connected region. The two images must be the same width. When one is taller, the rows both share are compared, and
  the extra rows of the taller image count as differing pixels and are reported as one full-width region below the
  shared rows, with the number of extra rows in `extraHeight`. A width mismatch is refused with `ErrWidthMismatch`,
  which `pixel-diff` exits 2 on.
- `status.go` — the three HTTP statuses the crawl judges, as plain numbers.

Behaviour is specified in `specs/apps/ayokoding/web/behaviours/parity-tools/parity-tools.feature` and bound at Unit,
Integration, and E2E level.
