# parity

Logic for the parity tools that `cmd/parity` runs: the URL inventory of the old ayokoding site, the gap report against the
new app, and the pixel diff of two screenshots. It holds no process state. Every file read, directory tree, write, and HTTP request goes through a
`Host`, so unit tests run over in-memory doubles, and `OSHost` is the only operating-system wiring.

## Files

- `parity.go` — `Host`, `OSHost`, and `Run`, the subcommand dispatch with its exit codes (2 for usage, 1 for unreadable or
  malformed input). It finds the repository root as the nearest directory with `repo-config.yml`. `runPixelDiff` reads
  two PNG files from the repository and prints the report; its flags may come before or after the two images.
- `inventory.go` — `BuildInventory` (sitemap paths, the redirect export, and route patterns, sorted and deduplicated, with
  no host) and `RoutePatterns` (locale roots expand to `en` and `id`; the tRPC transport and dynamic segments are left out).
- `crawl.go` — `CrawlInventory` and `CrawlSitemap`, which request each start once, with no retries and at most eight in
  flight (`MaxCrawlConcurrency`), and report each start that is not compatible. A plain URL must reach 200 within five
  permanent redirects; a redirect row must answer 308 to its location; a pattern adds its bare root and up to two sampled
  URLs. `KnownOldSiteDeadEnds` is the allowlist: a listed redirect start may end 404 at its recorded final address when its
  first hop is correct, and a listed start that now reaches 200 fails as stale. `ParseInventory` is the one decoder of the
  committed inventory.
- `gapreport.go` — `GapReport` (one request per URL, classified by status only) and `RenderGapReport` (markdown with
  counts, one row per URL, and one row per cause group).
- `host.go` — `newFetch`, the single-GET probe, and `noFollow`, which keeps a redirect as the reply.
- `pixeldiff.go` — `PixelDiff`, which decodes two PNG images with the standard `image/png` package, marks each pixel whose
  channels differ by more than the tolerance (8-bit steps), and returns the differing share and the bounding box of each
  4-connected region. The two images must be the same width. When one is taller, the rows both share are compared, and
  the extra rows of the taller image count as differing pixels and are reported as one full-width region below the
  shared rows, with the number of extra rows in `extraHeight`. A width mismatch is refused with `ErrWidthMismatch`,
  which `pixel-diff` exits 2 on.

Behaviour is specified in `specs/apps/ayokoding/web/behaviours/parity-tools/parity-tools.feature` and bound at Unit,
Integration, and E2E level.
