# Decisions, File Impact, and Recovery

## Decision record

These are final solution choices, not a history of editorial changes. The user resolved material
options before authoring; repository evidence settles the supporting implementation constraints.

| Decision                      | Selected and reason                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Alternatives and rejection                                                                                                                                                                                                                                                                    | Consequence / revisit trigger                                                                                                                                                                   |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 — Product scope            | Full current parity, including tools and private progress; this is the requested replacement experience.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A learning-only slice omits existing tools; a shell-only foundation does not satisfy the approved completion scope.                                                                                                                                                                           | More implementation work; revisit only if the user explicitly changes scope.                                                                                                                    |
| D2 — Coexistence              | Keep both apps on separate ports and preserve current content ownership; ongoing work can continue.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Immediate old-app removal conflicts with local parallel development; a duplicated content corpus causes drift.                                                                                                                                                                                | Two implementations run side by side until this plan completes.                                                                                                                                 |
| D3 — Source placement         | Read Markdown/manifests/assets in place; no cross-app code imports.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Moving into the new app disrupts active course plans; moving into a shared content tree expands their edit scope.                                                                                                                                                                             | Shared files may change on main; reconcile already-merged deltas at each boundary. Moving the corpus into `apps/ayokoding-web/` needs no code change; the default lookup prefers that location. |
| D4 — Runtime interface        | Native Go `net/http` handlers with `html/template` pages and htmx fragment endpoints; all discovered old tRPC consumers are app/test internal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | A tRPC compatibility layer adds transport work without a consumer; a separate REST/GraphQL service adds a boundary the local product does not need; a Go web framework adds an unneeded dependency — the user resolved stdlib.                                                                | New tests prove domain/UI semantics; revisit if a real external consumer is identified.                                                                                                         |
| D5 — Rendering                | Go goldmark HTML/GFM plus `yaml.v3` parsing, bluemonday sanitization, and small vanilla scripts; no Next runtime or Node content bridge.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Reusing a Node renderer retains a runtime/build bridge; hand-writing Markdown parsing duplicates mature libraries.                                                                                                                                                                            | Compatibility fixtures and go.mod dependency pins are mandatory.                                                                                                                                |
| D6 — Tool data                | Shared neutral JSON, old TS export adapters, direct Go readers, shared result vectors.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Copied data drifts; a TypeScript export pipeline remains a build-order dependency.                                                                                                                                                                                                            | Extraction is a coherent old-app-compatible unit; no price/rate/date refresh.                                                                                                                   |
| D7 — BDD engine               | godog as a normal Go module dependency following the `ayokoding-cli` pattern; nothing is vendored into `libs/`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Copying BeaverNest's Elixir ExBdd subtree would drag an Elixir toolchain into a Go app; installing original Cucumber separately duplicates what godog already proves in this repo.                                                                                                            | Bindings live in the app repo; refresh by bumping the module pin.                                                                                                                               |
| D8 — Execution order          | The plan-order DAG governs: Podman precedes Go, and Go precedes each AyoKoding plan; plan 14 also waits for plans 06–13 for its terminal gate.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Treating all work as independent would violate the user's order and plan 14's whole-series gate.                                                                                                                                                                                              | Other declared-independent AyoKoding plans may run in parallel after the rewrite; reconcile against current merged main.                                                                        |
| D9 — State/privacy            | No database/accounts; browser progress never enters htmx or fragment requests.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Server-stored progress changes the privacy contract; automatic cross-port transfer is a new product feature.                                                                                                                                                                                  | Preserve compatible local keys but explain origin isolation.                                                                                                                                    |
| D10 — Ports                   | Development 3102 and owned E2E 3191; flag, prefixed env, default precedence.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Reusing 3101 prevents simultaneous apps; generic PORT risks retargeting unrelated services.                                                                                                                                                                                                   | Register defaults in the port reference; busy port fails without killing/reusing another process.                                                                                               |
| D11 — Parity bar              | Full parity with `apps/ayokoding-www`, including page-by-page visual design and every URL of the old site, is the bar this plan must meet before it completes; this plan archives only when it is proven (owner, 2026-11-28).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Function-only parity with design deferred (the earlier D1 deferral) leaves a visibly different site live; publishing gaps and fixing them later returns 404s to indexed URLs.                                                                                                                 | Revisit only if the owner lowers the bar.                                                                                                                                                       |
| D12 — Corpus default          | Real corpus by default through repository-root discovery with two ordered candidates; the fixture only by explicit flag or variable; unreadable corpus fails startup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Require an explicit variable always (every dev and test command must set it; no zero-config run); a fixture-free build tag (two binaries for e2e, doubles the build matrix); keep the fixture default (the status quo; ships canned content if one variable is forgotten).                    | A forgotten setting now fails loudly instead of serving canned pages; revisit if the content move makes embedding the corpus in the binary possible.                                            |
| D13 — Content model           | One slug-keyed content tree and one generic `/{locale}/{slug...}` route registered after the specific routes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Extend `Page{Course, Slug, Kind}` with a kind per section and a route per section (a route and loader branch for every new tree, and search and sitemap must each learn them); pre-render static HTML at build time like Next (adds a build pipeline the plan excluded).                      | Specific handlers keep their extra behaviour; a new tree needs no code. Revisit if a section needs behaviour the generic page cannot give.                                                      |
| D14 — URL compatibility       | Compatible means 200, or at most five 308 hops ending in 200; the three old 307 redirects become 308; a committed inventory taken from the old app, plus a second pass over the new sitemap; `/api/trpc/*` stays 404.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Re-derive expected URLs from the corpus with a reimplementation of `contentUrl` (both sides can share one bug); crawl the live old site on every run (needs network and the old site alive); a sampled crawl (the owner requires every URL).                                                  | The inventory is a snapshot; `P7-Crawl` regenerates it. Revisit if the old site's URL set changes.                                                                                              |
| D15 — Search index            | Build the index from the tree inside the snapshot; reload replaces it atomically.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Precompute an index file at build time as the old app does with its search data (a second artifact to keep in step with the corpus); an external search service (new infrastructure the plan excludes); keep the canned index (the status quo; search finds nothing real).                    | Memory grows with the corpus and is measured in `P4-Search`; revisit if it exceeds the memory budget the owner records; none is recorded yet.                                                   |
| D16 — Site origin             | `AYOKODING_WEB_SITE_URL` with `--site-url`, default `https://www.ayokoding.com`, validated at startup.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Derive it from `Host` or `X-Forwarded-Host` (spoofable, forbidden by the common constraints); a compile-time constant (tests cannot retarget it); default to the local origin and set production in deploy configuration (a forgotten setting would publish `localhost` canonical URLs).      | Local runs emit production canonical URLs unless the test sets the variable, as the old app does. Revisit if the site gains a second public host.                                               |
| D17 — Production caching      | Revalidating pages with a strong per-generation `ETag` and 304; immutable hashed assets; `no-store` for fragments, errors, and fixture mode; permanent redirects cached for one hour.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `no-store` everywhere (the status quo; every request pays a full render and the owner asked for a caching definition); long `max-age` on pages plus purge (needs purge tooling); `s-maxage` for a CDN (depends on CDN configuration the plan does not own).                                   | Pages are always fresh and cheap to revalidate; assets need hashed URLs. Revisit if measured load on the origin host needs shared caching.                                                      |
| D18 — Design parity method    | A live side-by-side harness that compares the old and new sites from the same corpus, with a tolerance measured as the old site's own capture-to-capture noise; residual differences go to the owner.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Committed baseline screenshots (go stale whenever content changes and add binary weight to git); computed-style checks alone (miss spacing and rendering regressions); manual review only (not repeatable).                                                                                   | No regression guard remains once this plan completes; revisit then, and consider baselines captured from the accepted new pages.                                                                |
| D19 — E2E home ownership      | Create `ayokoding-web-be-e2e` and move `ayokoding-web-e2e` to `ayokoding-web-fe-e2e` now; leave the `ayokoding-www-*-e2e` homes unchanged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Rebuild the old homes in place (the rebuilt suites test another app, so the old suite would change); rename now and edit the old workflow to skip e2e (weakens a live gate).                                                                                                                  | Both names coexist; the reusable workflow keeps working for both sites.                                                                                                                         |
| D20 — E2E partition           | Select each home by feature file. The be home binds the nine HTTP-only feature files listed in 008; the fe home binds every other file under `behaviours/`. Inside the be home, the data-mode tags `@fixture` and `@fixture-unavailable` pick the fixture each config runs. They select data mode, not a layer, as the coverage exemptions convention allows (`coverage-exemptions-and-execution.md` lines 32-33 forbid only positive layer-selection tags). No scenario is exempt from E2E; the two refusal scenarios bind through the process boundary.                                                                                                                                                                                                                                                                                                                                                                                           | Positive `@http` layer selection, which lines 32-33 of the coverage exemptions convention forbid; moving all scenarios into `backend/` and `frontend/` folders like the old corpus (churns every binding path and the godog adapters); one home with two configs (the owner wants two homes). | Files and data-mode tags live in the corpus; rule C13 ignores them. Revisit if a rule starts reading tags for layer selection, or if a browser scenario needs a file that is HTTP-only.         |
| D21 — Post-deploy mode        | `BASE_URL` turns the be home's `test:e2e` into a read-only checker of that server; only its real-corpus config runs. The fe home has no `BASE_URL` mode.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A separate smoke suite for deployed servers (duplicates scenarios and drifts); run only the crawl after deploy (misses redirect and header contracts).                                                                                                                                        | The same scenarios prove local and deployed behaviour. Revisit if a deployed check needs a write.                                                                                               |
| D22 — Retired RPC             | `/api/trpc/*` is not reproduced and answers 404 on the new origin.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | A compatibility shim (no consumer exists, per D4); a redirect to a health route (hides the absence and has no consumer).                                                                                                                                                                      | A scenario pins the absence. Revisit only if an external consumer is found.                                                                                                                     |
| D23 — Indonesian namespace    | Serve `id/belajar`, `celoteh`, `konten-video`, and the root pages through the same generic tree at their existing paths.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Map them under `/id/learn/...` (changes URLs and breaks the compatibility contract); write separate Indonesian handlers (duplicates the tree).                                                                                                                                                | No slug is translated or invented. Revisit if the content plans restructure the Indonesian trees.                                                                                               |
| D24 — Parity tooling language | Go in `apps/ayokoding-web` (`internal/parity` for the logic, `cmd/parity` as the thin entry, run as `go -C apps/ayokoding-web run ./cmd/parity` from the repository root). Rejected: (a) a TypeScript script in the fe home, because that home is a dedicated E2E project whose row (summary matrix line 15) allows its owner's corpus only, with no independent Unit or Integration adapter, while the tool reads files and HTTP and needs both (the Executable tool row, line 14); (b) a separate tools project, because it adds a fourth project with its own BDD row, targets, and C24 classification for code that only the owner runs, while `apps/ayokoding-web` `test:unit` already gates the owner's Go Unit and godog bindings, and its typecheck builds `cmd/parity` (C24 forbids a practice exclusion there). Prior art: `apps/ayokoding-cli` is a Go tool with `cmd/`, `internal/`, godog bindings, its own `go.mod`, and no E2E home. |

**D25 — Last-updated time zone (owner decision, 2026-12-01).** The lesson and section last-updated line shows the
reader's browser time zone, as the old app does. The server emits the UTC instant in `<time datetime>`, a small client
script formats it to the reader's zone, and a reader without JavaScript sees the UTC date. The reason recorded for the
residual is that a date near midnight UTC can show a different day to a reader in another time zone. The change is a
follow-up code unit, `P6C-13 follow-up` in the [delivery checklist](../delivery.md), not part of the P6-Content merge.
Revisit only if the owner changes this decision.

**D26 — Closing bar for a pixel fix row (agent decision, owner may veto at the Phase 6 Gate re-check).** The owner
decided on 2026-12-01 that every "fix" row is fixed before cutover, and the Phase 6 outcome is "within the old site's
own measured noise". So a cell closes only when, with the accepted differences masked (D27), its pixel ratio is
`0.000000` at tolerance 1, its page height equals the old page's height, and its landmark count and heading outline
equal the old page's. Focus-order counts are recorded but do not block, as the owner accepted for lesson, section, and
plain pages (P6C-03) and the legacy page (P6G-01). A fix row closes when every cell it names meets this bar. Page-level layout rows use the bar of D32, which amends this decision. A row whose
own decision names another bar uses that bar: D29 for P6P-07. A cell that cannot meet the bar stays open: the unit isolates the cause from the region boxes, writes it into
the row, and the Gate re-check returns it to the owner; a unit never accepts or waives a row. Rejected: (a) "at or below
RED", the P6-Pages bar, because it left these rows open with no bound on the remaining difference; (b) a fixed ratio
such as 0.05, because no measurement supports the number, while D18 ties the tolerance to the old site's noise. Revisit
if several cells prove unreachable for causes that the owner finds acceptable.

**D27 — Accepted differences are masked in closing runs (agent decision, owner may veto at the Phase 6 Gate
re-check).** The accepted rows P6S-01 (primary navigation labels), P6S-05 (theme control), P6S-04 (footer About link),
and P6P-03 (Indonesian not-found copy) differ on every page, so a ratio of `0.000000` is unreachable unless they are
excluded. A closing run sets `DESIGN_PARITY_MASK=accepted`, and the harness passes the elements of those rows to
Playwright's screenshot `mask` option in both captures. Baseline (RED) runs never mask, so a RED run stays comparable to
the Gate report. `evidence/P6-Fix-Shell/accepted-masks.md` lists each mask with its row id; a mask may exist only for a
row that `evidence/P6-Gate/owner-decision.md` records as accepted. Rejected: (a) subtracting the accepted regions from
the report afterwards, because old and new boxes differ in size and position, so the subtraction needs pairing logic
that the harness lacks; (b) leaving the differences in and accepting any non-zero ratio, which makes the bar vacuous.
Revisit if a mask hides a region that also holds an unaccepted difference. D34 records the shared-rectangle form that
the shipped mode uses.

**D28 — Capture and design of the 500 page, row P6P-04 (agent decision, owner may veto at the Phase 6 Gate re-check).**
No real-corpus route returns a 500 on either site, so the harness gets an error mode, `DESIGN_PARITY_MODE=error`. It
starts the old app with its own variable `AYOKODING_WEB_CONTENT_DIR` pointing at a missing directory (no change to the
old app's code) and the new app with `--fixture unavailable-catalog`, and it samples the first content route for which a
probe shows the old error boundary, recorded in `evidence/P6-Fix-Misc/error-probe.md`. The new 500 page copies the old
boundary (`(content)/error.tsx`): the heading "Something went wrong", the text "An error occurred while rendering this
content.", and a "Try again" control that reloads the same URL, drawn inside the page shell that the old boundary sits in (the
probe records whether the old capture shows the header, footer, and sidebar), in English for both locales, as the old
page does and as the current generic page already is. The page still names no source path, listener, environment
value, or browser state, and it is still not stored (`no-store`). If the probe shows that the old boundary cannot be captured (the dev server draws
an error overlay, or no route throws), the unit stops and returns the probe to the owner; it does not substitute a
source-only comparison. Rejected: (a) adding a throwing test route to the old app, which the plan forbids; (b) a
Playwright `page.route` stub of the old response, which would test the stub, not the app.

**D29 — AI benchmark height, row P6P-07, under the accepted P6P-06 (agent decision, owner may veto at the Phase 6 Gate
re-check).** P6P-06 stays accepted: the composite tiering and the composite score stay, so tier text and per-row scores
differ from the old page and a pixel ratio of zero is unreachable. P6P-07 closes on structure and height instead: every
old section that does not depend on the consensus rule is ported, and the sections that exist only because of the
consensus rule (the consensus rule and order sentences, the no-consensus disclosure) are listed in
`evidence/P6-Fix-Misc/benchmark-sections.md` with their old heading and their equivalent under the composite rule. The
bar is the page height within 1 percent of the old page at the six width and locale pairs (the same bar the owner
accepted for P6L-02), and the heading outline of the old page (19 entries) present in the new page except the listed
consensus-only headings. Rejected: (a) adopting the consensus rule so the page matches pixel for pixel, which the
owner declined in P6P-06; (b) padding the page to the old height, which would match a number and not the content.

**D30 — Savings computations, rows P6P-08 and P6P-09 (agent decision, owner may veto at the Phase 6 Gate re-check).**
The Go calculator package gets three pure functions that mirror the old ones by name: `AnnualGross(monthly)` equals
`grossMonthlyToAnnual` (monthly times 12), `TotalComp` equals annual gross plus the non-salary compensation of the
`senior_swe` reference role (`savings.tsx`, `REFERENCE_ROLE`), and `PercentOfNet(part, whole)` equals `pct`: the
rounded part over the whole times 100, and an em dash when the whole is zero or negative. Rounding is
`math.Floor(x+0.5)`, because JavaScript's `Math.round` rounds halves toward positive infinity and a savings figure can be
negative, where Go's `math.Round` would differ. Expected values come from running the old functions on the recorded
inputs (a recorded command, saved in `evidence/P6-Fix-Calc/old-savings-vectors.md`) into a Go test table, not from hand
arithmetic. Rejected: (a) computing in the template, which has no Unit gate; (b) reusing `RoleTotalCompUSD`, which is the
matrix total, not annual gross plus non-salary compensation.

**D31 — Savings sort state, row P6P-10 (agent decision, owner may veto at the Phase 6 Gate re-check).** The sort is a
`sort` query field of the calculator state, with the values `desc` (default, the old default) and `asc`. The savings
header and the phone sort button become htmx controls that request the fragment with the flipped value, and the table
carries `aria-sort` and the button `aria-pressed`, as the old table does. The old app keeps its sort in component state
and never writes it to the URL; the new field is additive, and the old codec ignores an unknown field. Rejected: (a) a
client script that reorders the rows, which repeats the ordering rule in a second language and needs its own browser
tests; (b) a hidden form field, which loses the order on reload and breaks "A calculator URL restores all supported input
state". Revisit if a reader reports that the sort belongs out of shared links.

**D32 — Closing bar for a page-level layout row (owner decision, 2026-12-02; amends D26).** D26 stays as written for the
pixel fix rows it names. For a page-level row, a row closes when, for every cell of the row: (a) the page height is
within 1 percent of the old page's height at 375, 768, and 1280; (b) the landmark count and the heading outline equal
the old page's (D33 names the one accepted landmark difference); and (c) the pixel ratio is recorded and is not above
the cell's RED baseline ratio. The `0.000000` ratio of D26 applies only to component-state rows, such as an open menu,
sheet, or dialog. Rejected: keeping `0.000000` for page-level rows, because the page's own noise and the accepted
masks (D27, D34) leave no page-level cell at zero without a mask that hides real content. Revisit if the owner
wants the 1 percent height tolerance tightened.

**D33 — One `main` landmark on the calculator page (agent decision, owner may veto; recorded for P6G-02).** The new
calculator page keeps one `main` landmark. The old page nests a second `main` inside the layout's `main`, which is
invalid HTML (a document has one `main`) and an accessibility defect. The landmark bar of P6G-02 is therefore "equal to
the old page's landmark list except the old page's second `main`", so the count is 6 against the old 7.
`TestCalculatorLandmarks` expects 6, and its scenario text says so. Rejected: reproducing the second `main` to match
the old count, because it would repeat an invalid-HTML defect for the sake of a harness count, and the repository puts
accessibility first.

**D33 amendment (owner decision, option (a) of D38; P6-Fix-Calc).** The expected landmark count is the old page's count at each width, on both sites: six at 375 and seven at 768 and 1280 (measured in the P6-Fix-Calc final runs, `evidence/P6-Fix-Calc/final-r7-cells.md`). The one accepted difference is the Calculator tabs `nav`, which takes the place of the old second main that D33 removed. No other landmark or heading assertion changes.

**D34 — Shared accepted-mask rectangles in closing runs (owner decision, 2026-12-02; amends D27).** D27's mask mode is
accepted as shipped in commit `037876bf5`. Per-capture masks did not remove the accepted differences, so both captures
of a pair get the same mask rectangles, painted into each page before the screenshot, taken from the element boxes of
both sites. A RED or noise run never masks, and the spec refuses a masked row that `owner-decision.md` does not record
as accepted.

**D35 — Breadcrumb on the calculator page (agent decision, owner may veto; P6-Fix-Calc).** The calculator page renders the
old page's breadcrumb: a `nav` labelled Breadcrumb with Home, Tools, and the current page as `aria-current`. The old page
has it and accessibility comes first. Rejected: omit it, which drops a crumb and a navigation landmark the old page has.

**D36 — No new-only guidance text (agent decision, owner may veto; P6-Fix-Calc).** The selection guidance (shown when no
city is chosen) and the codec note are not rendered. No scenario in `specs` or `behaviours` requires that wording, and
the old page shows neither. The domain flag `NeedsCity` stays. Rejected: keep the text as visible new-only content. The
Go tests that asserted the paragraph now assert that it is absent.

**D37 — Last-updated line placement (agent decision, owner may veto; P6-Fix-Calc).** The last-updated line sits in the
shared filter area of the fragment, after the filters and before the results, as the old page places it in its shared
filters slot. The disclaimer block stays at the page end. Rejected: a page-level line after the tab panel. Card heads as
`div` (commit `9a219de21`) are accepted under the same owner review.

**D38 — Landmark count with the breadcrumb (resolved: option (a), coordinator decision with owner veto; P6-Fix-Calc).** The old page has seven landmarks: header,
Primary `nav`, layout `main`, page `main` (the second main, D33), Breadcrumb `nav`, footer, Footer `nav`. With D35 the new
page also has seven, but its set differs: it has a Calculator tabs `nav` (the old tab list is not a navigation landmark)
and no second main. `TestCalculatorLandmarks` still expects six, the old count minus the second main, so it fails at
seven. Options for the owner: (a) amend D33 so the expected count is the old count, with the tab `nav` listed as the one
accepted difference; or (b) make the tab list a non-navigation element. Rejected: changing the expectation without an
owner decision. Until decided, the test stays at six and the calculator landmark row stays open.

Repository prior art for D11 to D23 is listed in [006](./006-parity-program-design.md#alternatives-and-prior-art). Repository prior art for D1 to D10 is the existing site's core/shell boundary, its current URL codecs and tests,
the typed ordered redirect modules, existing per-owner Gherkin coverage, and `ayokoding-cli`'s Go
module: godog BDD, coverage-gate script, golangci-lint/nilaway/shfmt lint shape, and Nx
`lang:go` quality lane. External prior art is the official Go, goldmark, bluemonday, yaml.v3,
htmx, and Playwright documentation in the preceding companions.

**D39 — Component-state rows (P6-Fix-Rest; the bar the P6-Fix-Shell closing run applies).** A state row (the locale menu,
the mobile sheet, and the dialogs) is compared on its component only. Each site's capture is the component's own box,
grown by an 8 px backdrop margin, with the selector given for that site. The ratio must be `0.000000` under the accepted
mask. The page under the component is left to the page-level row, which D32 governs. The closing run and the coordinator
cited D39, but this file did not record it; it is recorded here as the closing run defines it.

**D40 — Last-updated time on the Learn pages (P6C-13; pending owner reversal).** The Go server writes the UTC instant and
the UTC text, and the browser script rewrites the text to the reader's zone, as PR #813 and scenarios AYB-062 and AYB-063
specify under D25 (owner, 2026-12-01). The coordinator asked to keep UTC on the server and to record the difference from
the old browser-zone behaviour. This unit changes no code. The difference is an accepted difference until the owner
reverses D25: before the script runs, the page text is UTC, where the old page showed the reader's zone at render.

**D41 — Development-server chrome on the old capture (coordinator decision, P6-Fix-Rest).** The old app runs under `next dev`, which draws a development-only badge (the `nextjs-portal` element, "1 Insight") at the viewport's bottom-left corner. That badge is dev-server chrome, not the design of the old production site. The harness therefore hides `nextjs-portal` on the old capture only, before the screenshot. The new site is a production binary and draws no such element. No mask is added, and no bar is loosened. The same run also waits for the old drawer's tree rows before capturing the old site (a client effect fills the tree after the open), so the state row reads the content both sites show.

**D42 — Course landing follows the old course page (coordinator decision, P6-Fix-Rest, reversible).** The course landing counts and starts the lesson sequence the old app uses (`lessonSequence`, the learning pages from the old course-start page; for accounting-foundations, two pages from `learning/overview`, where the new landing counted three from the root overview). It shows the old progress block above the start button (status word, "N of M pages done", a 2 px bar, and "Saved in this browser" while storage works), and the last-updated line after the contents. The AYB-053 outline notice stays. No Gherkin scenario requires the all-pages list, so no feature file changed. Four unit tests that encoded the all-pages list now use a learning section or expect the empty sequence the old app gives a course without one. Measured (course landing, en, light; old to new): 375 1315 to 1561, 768 1498 to 1417, 1280 1498 to 1297; the 1 percent height bar is not met at any width, recorded as a P6L-03 exception for the owner (see `evidence/P6-Harness/design-parity-exceptions.md`).

**D43 — Search results use the text around the match (coordinator decision, P6-Fix-Rest, reversible).** A result's excerpt is the body text around the query's first match, 60 characters either side, with an ellipsis on each cut side, as the old app's `createExcerpt` does. AYB-036 asks for a matching excerpt, so the description excerpt is no longer the result excerpt. A body without the query's text shows its first 150 characters. The index keeps the description for each entry. Ranking is not reproduced: the old FlexSearch index orders within-field matches by its own scores, and a FlexSearch-equivalent engine is out of scope, so the query "go" keeps a recorded ranking exception (old top three Governed Path, Governance and risk scenarios, Golden-path brief; new Governed Path, Governance and risk scenarios, Capstone: Status Check with a Goroutine). Measured (search dialog results, en 375 light): ratio 0.308492 to 0.305014. Evidence: `evidence/P6-Fix-Misc/search-query.md`.

**D44 — The desktop sidebar tree extends the page (coordinator decision, P6-Fix-Rest, reversible).** The old sidebar does not clip its section tree: the tree's scroll wrapper is as tall as the tree, so a tree taller than the article extends the document. The new sidebar's `nav` clipped its tree to the 736 px aside, so the course landing, section index and lesson pages stopped at the article height (course landing 768 and 1280: 1199 and 1079 against the old 1498). The rule now lets the tree extend the document (`[data-sidebar-nav] nav` uses `overflow-y: visible`, `overflow-x: clip`; the Gherkin scenario is in `bilingual-shell.feature`, the red test is `TestDesktopSidebarTreeIsNotClipped`). Measured after the rule (course landing, 768 and 1280): 1585 against the old 1498, +5.8 percent, which does not reach the 1 percent bar. The old document height is the tree's height from its own top; the new one adds the 65 px aside offset and the 16 px nav padding and a 6 px tree difference. Injected variants (nav padding-top 0: 1569; aside auto height: 1947; no sticky: 1585; nav height auto: 1585) did not reach 1498, so the residual is recorded as a measured blocker for the owner to decide. Reverting D44 means restoring `overflow-y: auto` and `overflow-x: hidden` on `[data-sidebar-nav] nav`.

**D45 — The course paths block keeps the old label (coordinator decision, P6-Fix-Rest, reversible).** The old course page's paths block is a navigation landmark labelled, and headed, "This course is part of". That text is hard-coded English in the old component (`path-course-links.tsx`), so the old Indonesian page shows the same English. The port used "Paths that include this course" (English) and "Jalur yang memuat kursus ini" (Indonesian). The port now uses "This course is part of" in both locales, as the old page does. Gherkin: the course-catalog-and-paths scenario "A course that belongs to a path names its paths in a navigation landmark" has the label step. Reverting D45 means restoring the two labels in `learn_course.go`.

**D46 — Owner decisions on the open P6-Fix-Rest rows (owner-approved, 2026-12-04).** The owner answered two questions through AskUserQuestion on 2026-12-04. The wording below is the coordinator's relay of those answers, not a verbatim copy.

- (a) Page height, course landing, section index and lesson at 768 and 1280: "accept +5.7 percent page height for course landing, section index and lesson at 768 and 1280, as a measured exception (the tree and the behaviour match; the residual comes from how the old page measures its overflow container)." This keeps the D44 rule and accepts its residual (measured: course landing 1585 against 1498, section index and lesson 1617 against 1530). This supersedes, for the 768 and 1280 band, the 2026-12-01 owner acceptance that the old sidebar overflow is not copied (P6C-01 and P6C-02).
- (b) Search results: "keep the 2000-character clip (same as the old production index), record that the old dev server uses full bodies (so the dev reference differs from production), and accept the 'go' ranking and the Indonesian result-count difference as the D43 exception." No code change. Measured: the old dev dialog returns 7 Indonesian rows for "go" against 4 in the port; the four old-only pages match only after character 2000.
  Reversal: (a) follows D44's reversal steps (restore `overflow-y: auto` and `overflow-x: hidden` on `[data-sidebar-nav] nav`, then accept the old 1498 and 1530 heights or re-measure); (b) would mean removing `bodyClip` in `internal/search/build.go`.

**D47 — Phase 6 fix units delivered as three staged pull requests (owner request; recorded at the Phase 6 close-out, 2026-12-04).**
The delivery checklist gave each fix unit its own branch and its own pull request (`ayokoding-web-p6-fix-shell`,
`-learn`, `-calc`, and `-misc`, step C1 and step C6). The owner asked for staged delivery instead ("masukin bertahap aja
ini"), and the four units ran together on the shared branch `ayokoding-web-p6-fix`; the work that remained after
`P6-Fix-Shell` and `P6-Fix-Calc` is recorded under `evidence/P6-Fix-Rest/`. The work reached `main` as three squash
pull requests: #820 (`3d3c06349`, stage 1), #822 (`e052f43dd`, stage 2), and #823 (`41c7c2c84`, stage 3). The per-unit
branches were never cut and no per-unit pull request exists. Each stage kept the natural-seam, cost-benefit, proof, and
rollback sections of C6 in its body, and each is reverted by reverting its squash commit. The C6 evidence of each unit
is `evidence/P6-Fix-<unit>/c6-post-merge.txt`, which names the three pull requests. The bars, rows, and owner decisions
(D26 to D46) are unchanged; only the delivery shape differs from the checklist.

**D48 — An Indonesian course with no Indonesian page answers 404 (coordinator decision, 2026-12-05; reversible).** The old app
answers `404` for `/id/learn/courses/<course>`, `/id/learn`, and `/id/learn/courses`, and `prd.md` does not promise Indonesian
counterparts for English-only courses. The new app answers the localized `404` for an Indonesian course landing whose course has
no published page in the locale, and the Indonesian sitemap omits it. The Indonesian Learn home, catalog, and paths stay `200`
(the shell's Courses link, AYB-044, and the old spec AYW-156 rely on them); suggestion S-01 asks the owner whether they should
also answer `404`. Reversal: remove the locale check in the course handler and the sitemap filter.

**D49 — Code blocks use goldmark syntax highlighting (coordinator decision, 2026-12-05).** The plan's own text (`002`) specifies
goldmark's highlighting extension with a bundled language set and the accessible light and dark palette, and the old pages
colour tokens. The extension is wired with class-based output and a stylesheet palette; an unknown language still renders
escaped, readable code with working copy.

**D50 — The sidebar never overlaps the footer (coordinator decision, 2026-12-05; refines D44 and D46a).** The tree keeps
extending the document as D44 requires, but the footer always sits below it; the old overflow past the footer is not copied
(owner, 2026-12-01, P6C-01 and P6C-02). A pixel row that changes is recorded in `design-parity-exceptions.md` with this
decision cited.

**D51 — Page titles use the old `%s | AyoKoding` template (coordinator decision, 2026-12-06).** The old root layout sets the title
template `%s | AyoKoding` with the default `AyoKoding`, so every old page title reads `<page title> | AyoKoding` except the home
page. The new app does the same in one place, in the locale of the page (AYB-014): the calculator and benchmark titles are the old
`calcTitle` and `aiBenchTitle` values, and the Indonesian not-found title is "Tidak ditemukan". One deliberate improvement: the old
tools index has no title and prints the bare default, so the new tools index prints "Tools | AyoKoding" ("Alat | AyoKoding"),
because a bare site name identifies no page (WCAG 2.4.2). Reversal: drop the suffix helper.

**D52 — The Indonesian Learn home and catalog keep answering 200 (coordinator decision, 2026-12-06; closes S-01; reversible).**
The old app answers `404` for `/id/learn` and `/id/learn/courses`, but the old header links "Learn" to `/browse`, while the new
shell's accepted primary navigation (P6S-01, AYB-014) links "Kursus" to `/id/learn/courses`. A `404` there would turn a primary
navigation link into a dead end, and AYB-044 and the old spec AYW-156 rely on the Indonesian Learn pages. D48 already answers the
real gap (an Indonesian course landing with no Indonesian page). Reversal: add the locale check D48 uses to the two handlers and
repoint the Indonesian Courses link.

**D53 — Sidebar labels keep `overflow-x: clip` and gain the old `title` tooltip (coordinator decision, 2026-12-06; closes S-02).**
The old tree sets `title={node.title}` on each link so a clipped label stays recoverable; D44 keeps the clip. The new tree sets the
same attribute. No layout change.

**D54 — No print styles (coordinator decision, 2026-12-06; closes S-03, not implemented).** The old app has no print rules, so
nothing is lost against the preserved appearance. A print layout is a new feature, not a defect; the scenario proposal stays in
`evidence/P8-Testers/findings/ewt-findings.md` for the owner to authorize.

**D55 — The language menu keeps swapping only the locale segment (coordinator decision, 2026-12-06; closes S-04, not
implemented).** The old `buildLocaleSwitchHref` does the same, and AYB-040 asks only that an available translation is kept. A
closest-page fallback is a new behaviour; the scenario proposal stays in the EWT report.

**D56 — Search does not index course and path landings (coordinator decision, 2026-12-06; closes S-05, not implemented).** The old
search data holds only non-section, non-draft content pages (`generate-search-data.ts` filters `!c.isSection`), so a course landing
is not searchable by name there either, and `search.feature` protects only lessons and tools.

**D57 — Search result titles stay the page title (coordinator decision, 2026-12-06; closes S-06, not implemented).** The old result
row shows the page title with a separate section-path line, as the new row does; the old dialog caps at 10 results with no "more"
cue, and D43 and D46b already accept the new ranking and cap.

**D58 — No glosses for the benchmark and calculator terms (coordinator decision, 2026-12-06; closes S-07, not implemented).** The
old tools carry no glosses beyond the "OOP" one the new page keeps. New explanatory copy in two locales is a content decision for the
owner, not a defect against the preserved appearance.

**D59 — No level filter or "start here" cue on the catalog (coordinator decision, 2026-12-06; closes S-08, not implemented).** The
old catalog (`course-catalog.tsx`) has neither; the P6 catalog fix matched it. A beginner cue is a product feature for the owner.

**D60 — The consistent 2 px focus ring stays (coordinator decision, 2026-12-06; closes S-09, not implemented).** The old mixed
indicators (browser outline on links, a shadcn ring on controls) are not copied: the single 2 px ring is consistent and more
visible, and DWT-009 itself calls it consistent and arguably better, "a fidelity note, not an accessibility fail".

**Round-2 tester decisions (coordinator, 2026-12-06; reversible).** The three charters re-ran against the batch-1+2 head
`b68e69a94` and filed EWT R2-01..R2-08, UWT-01..12 (plus B-1..B-4 and C-1..C-5), and DWT R2D-01..R2D-03. Each finding was
re-validated against its spec, the plan, and the old app source (read only). Fixes are test-first (AYB-117 to AYB-123);
everything else is decided below, and the owner may reverse any of it. B-1 stays an open owner question (no oracle).

**D61 — Indonesian course links fall back to the available landing (coordinator decision, 2026-12-06; fixes R2-01, reversible).**
A course with no Indonesian page has no Indonesian landing (AYB-075, D48), yet the Indonesian catalog and path rows
offered its `/id/learn/courses/<course>` URL — all 182 catalog links and 114 of 115 path links answer 404. The offered
link now falls back to the English landing (`courseLandingHref`); `catalogCardFor`, `syllabusFor`, and the Continue
catalog share the English sequence and page links too, so stored progress still matches (P8T-02 shared-set principle,
UWT-02). The landing 404 and the sitemap omission (D48) are unchanged; a course published in neither locale keeps the
requested locale's URL. Reversal: repoint the three call sites at the locale-prefixed URL and the sequences at the
locale walk.

**D62 — A 20-digit gross salary keeps its full digits (coordinator decision, 2026-12-06; R2-02 rejected, not a defect).**
The reported `1,200,000,000,000,000,000,000` annual gross is exactly what AYB-109 (P8T-21) specifies for the
`99999999999999999999` input, and the old app's `parseNonNegNumber` has no magnitude bound either: it passes the
float through and prints the same digits with `toLocaleString`. There is no cap in either implementation, so the
re-raise is rejected against the spec and the old-app oracle; AYB-109 stands.

**D63 — The Indonesian not-found page carries the old English sentence (coordinator decision, 2026-12-06; fixes R2-03,
reversible).** The Indonesian page had only its heading while the English page explains itself; the old `not-found.tsx`
renders "The page you are looking for does not exist or has been moved." in both locales (P6P-03), so the sentence is
now unconditional and the heading stays localized (D51). Reversal: restore the `{{if ne .Shell.Lang "id"}}` guard, or
authorize an Indonesian sentence.

**D64 — The locale switch keeps swapping only the locale segment (coordinator decision, 2026-12-06; UWT-01 and R2-08
not implemented).** The old `buildLocaleSwitchHref` swaps the segment with no existence check, so switching locale on a
renamed slug (`/en/rants/...`, `/id/celoteh/...`, `/en/about-ayokoding`) offers a 404 in the old app exactly as in the
new one; the no-JavaScript fallback to the locale home is already strictly better. Mapping renamed slugs (and pointing
`hreflang` at the translations, C-3) is new behaviour, not a defect; the scenario proposal stays in the UWT report.
D55 stands. Reversal: build the slug map and serve it to the switcher.

**D65 — The Indonesian Learn home resumes stored progress from the English sequence (coordinator decision, 2026-12-06;
fixes UWT-02, reversible).** With identical stored progress `/en/learn` showed the Continue card while `/id/learn`
stayed in start mode, because no Indonesian lesson exists anywhere in the corpus and every id continue entry kept an
empty key set. `continueCatalogFor` now falls back to the English sequence, links, and landing; a course with no
sequence in either locale (an outline course) still never resumes. There is no old-app oracle (the old `/id/learn`
answers 404); the fix follows the P8T-02 shared-set principle. Reversal: drop the fallback branch.

**D66 — The phone sheet keeps the drawer-width control (coordinator decision, 2026-12-06; UWT-03 not a defect).** The
control, its position at the top of the sheet, its labels, and its storage key (`ayokoding-mobilenav-width`) mirror the
old `MobileNav` drawer exactly (DD-7: preset widths, not free drag), including the benefit hint the old UWT-005 fix
added. Initial focus also matches: the old Radix sheet focuses the first tabbable control, which is the same preset
button. Nothing is changed.

**D67 — The landing path pill keeps the card's 1.5 rem side rhythm (coordinator decision, 2026-12-06; fixes UWT-04,
reversible).** The title and description are inset 1.5 rem each side while the full-width pill had no right inset, so
its wash touched the card's right edge (a 1 px clearance in this environment, an observed bleed in the tester's). The
pill now carries `margin: 0 1.5rem 0.375rem`, closer to the old content-width Badge the DWT-005 comparison accepted.
Reversal: restore the left-only margin.

**D68 — The 404 pages keep the old heading outline (coordinator decision, 2026-12-06; UWT-05 not a defect).** Both
locales render zero `h1`, exactly as the old `not-found.tsx` does (its heading is an `h2`, "Page Not Found"). AYW/AYB
pin no `h1` for the error page; changing the outline would diverge from the matched old structure (P6-Fix-Misc,
UWT-021). Nothing is changed.

**D69 — The lesson keeps the old heading demotion (coordinator decision, 2026-12-06; UWT-06 not a defect).** The
`H1` + identical `H2` is the page title plus the body's own `# ...` heading demoted by the shared normalization: the
old `normalizeHeadingLevels` maps the first body heading to `h2` while the page owns the `h1`, so the old lesson renders
the same duplication from the same Markdown. Nothing is changed.

**D70 — The search dialog keeps its polite status announcement (coordinator decision, 2026-12-06; UWT-07 not a defect).**
The no-results text appears twice in the DOM by design: the visible empty state (not in a live region) and the
visually-hidden `role="status"` region that announces the result count (P8-F2, scenario-bound by AYB-036). There is a
single announcement plus normal readable text; removing the status would regress the deliberate P8-F2 fix, and the old
`cmdk` dialog announces less, not more. Nothing is changed.

**D71 — `/id/learn` and `/id/belajar` stay separate pages (coordinator decision, 2026-12-06; UWT-08 disproven, C-4 not
implemented).** The finding's premise does not reproduce: `/id/learn` is the Learn home (paths, Continue card,
canonical `/id/learn`) and `/id/belajar` is the docs section index (canonical `/id/belajar`); the mains, headings, and
canonicals all differ (verified over HTTP at the test head). A redirect collapsing one into the other would break real
navigation. Nothing is changed.

**D72 — English app routes with localized content slugs stay (coordinator decision, 2026-12-06; UWT-09 not a defect).**
The old app uses the same scheme: locale-parametric English route segments (`/[locale]/browse`, `/[locale]/tools`) with
localized content slugs (`belajar`, `celoteh`, `tentang-ayokoding`, `konten-video`). `/id/learn` and `/id/browse` are
new app routes kept `200` by owner-accepted D52; `/id/jelajahi`, `/id/rants`, and `/id/about-ayokoding` 404 in the old
app too. Nothing is changed.

**D73 — Path cards keep the manifest English (coordinator decision, 2026-12-06; UWT-10 not a defect).** The old locale
home renders `manifest.title` and `manifest.description` untranslated in both locales, as do the old path landings; the
manifests are English-only data. Translating them is a content decision for the owner, not a defect. Nothing is
changed.

**D74 — Calculator wide tables are focusable labelled regions (coordinator decision, 2026-12-06; fixes UWT-11,
reversible).** The `.calc-cost-desktop` overflow wrapper existed in neither app with keyboard access (the old
`overflow-x-auto` div has no tabindex either), but a scroll region no keyboard reader can focus is a genuine barrier,
and the fix is one standard pattern: `tabindex="0"`, `role="region"`, and a localized label per tab (new-app copy keys
`costTableLabel`, `savingsTableLabel`, `minRoleTableLabel`, marked as such). Reversal: drop the three attributes.

**D75 — An empty search page prompts for a query (coordinator decision, 2026-12-06; fixes UWT-12, reversible).** The old
app has no `/search` page, so there is no oracle; answering "No results found" with no next step is a dead end of the
new surface. The page now renders a `data-search-prompt` guidance line when the trimmed query is empty, in both
locales; a term with no match still renders `data-search-empty` (AYB-071), and the dialog fragment (which never sets
`Prompt`) is unchanged. Reversal: drop the `Prompt` flag and the prompt branch.

**D76 — The search trigger keeps the `⌘K` glyph on all platforms (coordinator decision, 2026-12-06; B-2 confirmed).**
The old header renders the same `{String.fromCharCode(0x2318)}K` kbd hint on every platform while `Ctrl+K` works on
Linux/Windows. Internal consistency and old parity agree. Nothing is changed.

**D77 — Only `Ctrl/⌘+K` focuses search (coordinator decision, 2026-12-06; B-3 confirmed).** The old dialog binds only
`(metaKey || ctrlKey) && key === "k"`; no `/` shortcut exists in either app. Consistent and intended. Nothing is
changed.

**D78 — Reset progress keeps the native confirm (coordinator decision, 2026-12-06; B-4 kept, owner may authorize a
styled dialog).** The old app confirms through a styled Radix dialog (`resetDialogTitle`/`resetDialogBody`), so the
native `confirm()` is not old parity — but it is functional, safe, and accessible, and a matching styled dialog is new
surface work (markup, focus trap, styling, localized strings that already exist) with a cost/benefit call that belongs
to the owner. The oracle evidence is recorded here; reversal means authorizing and building that dialog.

**Superseded (owner authorization, 2026-12-23).** The owner has authorized the styled reset dialog, so the native `confirm()` is no longer the kept behaviour. The target is the old styled dialog (`resetDialogTitle`/`resetDialogBody`) with its existing localized strings. Building that dialog is new surface work and is not done by this note; the entry above stays as the record of the original coordinator decision.

**D79 — Single-line shell fences fall back to the fish lexer (coordinator decision, 2026-12-06; fixes R2D-01,
reversible).** Chroma's shell lexers return a one-line command as a single `Text` token, so three one-line `bash`
blocks rendered single-colour while the old page colours command, flags, strings, and comments distinctly
(AYB-088). When the bundled lexer yields no spans, `bash`/`sh`/`shell` fences retry through fish, which names the
command (`tok-nf`) and flags (`tok-na`); the fence language, label, and copy control are unchanged, and blocks the
bundled lexer already spans render byte-identical output. Reversal: drop the fallback map.

**D80 — Breadcrumb labels keep the old slug derivation (coordinator decision, 2026-12-06; R2-04 not implemented).**
Round 1 already showed the old breadcrumb derives "Api design" from the slug the same way (EWT-18, class (b)); the
old derivation was never verified as a contract, and AYB pins no label format. Sourcing titles from the sidebar is a
suggestion for the owner. Nothing is changed.

**D81 — Deep sidebar labels keep `overflow-x: clip` with no ellipsis (coordinator decision, 2026-12-06; R2-05 and
R2D-02 not implemented).** D44 keeps the clip and D53 added the old `title` tooltip; every sidebar link carries its
full label as `title`, and the phone sheet's Wide preset is the touch reader's recovery. The repeated ellipsis
suggestion is refused again; D44 and D53 stand. Nothing is changed.

**D82 — No print styles (coordinator decision, 2026-12-06; R2-06 not implemented).** D54 stands: the old app has no
print rules and a print layout is a new feature. Nothing is changed.

**D83 — Search does not index course and path landings (coordinator decision, 2026-12-06; R2-07 not implemented).**
D56 stands: the old search data holds only non-section pages, and `search.feature` protects lessons and tools.
Nothing is changed.

**D84 — Path-card links keep their full-content accessible names (coordinator decision, 2026-12-06; C-1 not
implemented).** Every card link already has an accessible name (title, description, badge, action) and the site has no
unnamed links; the old concise `aria-label` ("Start the X path — N courses") is a naming improvement the owner can
authorize. Nothing is changed.

**D85 — Header icon buttons keep 36 px targets (coordinator decision, 2026-12-06; C-2 not implemented).** The old app
mixes 36 px icon buttons with 44 px preset buttons exactly as the new one does; enlarging touch targets moves
harness-pinned pixels for an unmeasured gain. Nothing is changed.

**D86 — `hreflang` alternates keep pointing at locale roots (coordinator decision, 2026-12-06; C-3 not implemented).**
Pointing alternates at translations depends on the slug mapping D64 refuses; the current alternates never 404.
Nothing is changed.

**D87 — Long sidebar lists are not collapsed (coordinator decision, 2026-12-06; C-5 not implemented).** The mobile
breadcrumb collapsing works and stays; collapsing sidebar lists would contradict D44 (the tree extends the document)
for no proven gain. Nothing is changed.

**D88 — The uniform 2 px focus ring stays (coordinator decision, 2026-12-06; R2D-03 not implemented).** D60 stands;
R2D-03 itself suggests accepting it. Nothing is changed.

**Owner question left open (no oracle).** B-1: the theme toggle names the current state ("Light" while light) rather
than the action. The old app uses a dropdown menu ("Toggle theme" trigger with Light/Dark/System items), so the old
app cannot confirm or deny the toggle's label and no AYB pins it; the owner decides whether to keep the state name or
rename to the action.

## File-Impact Analysis

The tree is repository-relative. `[N]` means new; `[E]` edit; `[G]` generate/regenerate. No current
app or content deletion is planned. Bounded families are discovered and recorded before editing.

```text
.
├── apps/
│   ├── ayokoding-web/ [N] — one new Go module, customized below
│   │   ├── go.mod, go.sum [N] — module github.com/wahidyankf/ose-public/apps/ayokoding-web, go 1.26, godog/goldmark/bluemonday/yaml pins
│   │   ├── cmd/ayokoding-web/main.go [N] — validated --port launcher, env resolution, listener
│   │   ├── internal/{content,coursepaths,search,tools/benchmark,tools/calculator,web}/**/*.go [N]
│   │   ├── internal/web/templates/**/*.html [N] — pages, fragments, layout primitives
│   │   ├── assets/{js,css}/**/*.{js,css} [N] — htmx vendor pin, vanilla progress/theme/copy/math hooks, existing visual tokens
│   │   ├── tests/{bdd,integration,fixtures}/** [N] — godog features glue, httptest suites, synthetic corpus
│   │   ├── scripts/coverage-gate.sh [N] — COVERAGE_MINIMUM=99 gate reused from ayokoding-cli shape
│   │   ├── behaviour-coverage.json [N] — unit/integration/e2e adapters over tests/bdd + specs corpus
│   │   ├── project.json, README.md [N]
│   │   └── .env.example [N] — placeholders and documented local-only settings
│   ├── ayokoding-web-e2e/ [D] — renamed to ayokoding-web-fe-e2e by P3-E2E; the name no longer exists
│   ├── ayokoding-cli/
│   │   └── (unchanged precedent only; no edits — godog/coverage/lint shape is referenced, not modified)
│   └── ayokoding-www/
│       ├── src/features/ai-benchmark/core/data/{models,benchmarks,operators}.ts [E]
│       ├── src/features/cost-of-living-calculator/core/data/{cities,roles,fx}.ts [E]
│       ├── tests/unit/**/{benchmark,calculator,data}*.test.ts [N/E] — characterize imports/results
│       └── project.json [E] — shared-data dependency and cache-input edges only
├── libs/
│   ├── ayokoding-data/
│   │   ├── README.md, provenance.md, project.json, package.json [N]
│   │   ├── data/{ai-benchmark,cost-of-living,fx}.json [N]
│   │   └── test-vectors/{benchmark,calculator,url-state}.json [N]
│   │   └── test/unit/data.test.ts, behaviour-coverage.json [N]
│   └── README.md [E] — annotated new-library entries
├── scripts/{behaviour-coverage.mjs,behaviour-coverage.test.mjs} [E only if a Go binding gap is proven; the .go extractor already exists]
├── scripts/workflow-language-lanes.test.mjs [E] — Go-owner lane regression already covers lang:go; extend only with the new project tags
├── .github/workflows/pr-quality-gate.yml [E] — no new job: the Go lane already detects lang:go; register the new projects' tags only
├── repo-config.yml [E] — project/stack, metadata, and enforcement inventory
├── repo-governance/development/quality/stacks/repository-adapter.md [E]
├── repo-governance/development/quality/stacks/repository-adapter/adopter-decisions.md [E]
├── docs/reference/{monorepo-structure,web-sites}.md [E]
├── package-lock.json [G] — only if new workspace/test dependencies require it
├── specs/apps/ayokoding/{README.md,web/**} [N/E] — proof-ownership wording Go-ified in the landing unit; behavior contracts unchanged
├── specs/README.md [E] — owner/library navigation
├── plans/{README.md,backlog/README.md,in-progress/README.md,done/README.md} [E when lifecycle changes]
├── plans/{backlog,in-progress}/ayokoding-learn-revamp-*/README.md [E] — live plans 06–14 awareness only
└── plans/in-progress/ayokoding-app-web/** [N] — this plan package; lifecycle moves at archival
```

### Parity program additions (2026-11-28 amendment)

Markers: `[N]` new, `[E]` edit, `[D]` delete, `[G]` generated. Paths marked "discover" are bounded
families that the named unit lists in its evidence before editing. Nothing here edits
`apps/ayokoding-www`, its two e2e homes, `apps/ayokoding-cli`, or any course content.

```text
.
├── apps/
│   ├── ayokoding-web/
│   │   ├── cmd/ayokoding-web/main.go [E] — corpus resolution, fail-fast startup, --site-url (P3-Corpus, P5-Discovery)
│   │   ├── internal/web/{config.go,seed.go,server.go} [E] — fixture only when selected; real deps; generic route; one cache-header helper (P3-Corpus, P4-Tree, P5-Cache)
│   │   ├── internal/web/{redirects.go,discovery.go [N],entrypages.go [N],cache.go [N]} — 308 for the three by-example parents; sitemap/feed/robots; landing, browse, tools index; ETag helper
│   │   ├── internal/web/templates/**/*.html [E/N] — landing, browse, tools index, section page, feed, sitemap, robots, layout stylesheet and asset hashes
│   │   ├── internal/web/assets/css/** [E] — design parity styles, one partial per page family (P6-*)
│   │   ├── internal/content/{tree.go,load.go,pipeline.go} [N/E] — slug-keyed tree over every Markdown file; SafePath for nested lessons (P4-Tree)
│   │   ├── internal/search/{search.go,build.go [N]} [E] — index built from the tree at snapshot time (P4-Search)
│   │   ├── tests/bdd/suite_test.go, tests/bdd-integration/suite_test.go [E] — each gains a `@scenario <path>: *` reference line for every new or split feature file (rule C13 reads the paths), added by the unit that creates the file
│   │   ├── tests/bdd/**, tests/bdd-integration/**, tests/fixtures/** [E/N] — drivers and fixtures for the new scenarios; fixture selected explicitly (every unit)
│   │   ├── internal/parity/{inventory.go,gapreport.go,pixeldiff.go} [N] + *_test.go — migration tooling inside the owner: inventory generator and status-only gap report (P3-Inventory), pixel diff (P6-Harness); Unit tests with injected readers and no filesystem or network
│   │   ├── internal/parity/README.md [N] — the package index: the `Run` dispatch, the `OSHost` seam, and the flag contract with its defaults (P3-Inventory)
│   │   ├── internal/web/testdata/www-redirects.json [N] — the export of the six www redirect modules, written by the inline recorded Node command in P3-Inventory (rerun in P7-Crawl); test data for the drift test, not code, so no C24 declaration applies
│   │   ├── internal/web/redirects_drift_test.go [N] — Unit drift test: embeds testdata/www-redirects.json; allowlist of exactly the three by-example 307/308 differences (D14); test:unit and test:quick inputs add internal/**/testdata/** and apps/ayokoding-www/src/redirects/** (P4-Redirects)
│   │   ├── cmd/parity/main.go [N] — thin entry calling `parity.Run` (internal/parity), the only filesystem and network entry of the tooling; subcommands inventory and gap-report (P3-Inventory), pixel-diff (P6-Harness)
│   │   ├── tests/fixtures/parity-tools/* [N] — `sitemap.xml` and `inventory.json` (P3-Inventory) and the PNG pair (P6-Harness), read by the Go tests and by the fe steps through their paths
│   │   └── .env.example, README.md [E] — new defaults, AYOKODING_WEB_SITE_URL, corpus lookup (P3-Corpus, P5-Discovery)
│   ├── ayokoding-web-fe-e2e/ [E] — git mv of apps/ayokoding-web-e2e (P3-E2E)
│   │   ├── playwright.real-corpus.config.ts [N] — the rename of playwright.config.ts (P3-E2E); binds every feature file under behaviours/ except the nine HTTP-only files; per-project testDir: `bdd-<browser>` projects (bddgen output, outputDir .features-gen/fe-real-corpus) and `specs-<browser>` projects (tests/e2e, browser-progress and playwright-owned-server; htmx-fragments moved to the fixture config in P3-Corpus); AYOKODING_WEB_FIXTURE=parity removed in P3-Corpus; no BASE_URL mode
│   │   ├── playwright.fixture.config.ts [N] — created in P3-Corpus: one `specs-chromium` project whose testMatch is tests/e2e/htmx-fragments.spec.ts, started with AYOKODING_WEB_FIXTURE=parity; deleted in P5-Surfaces when the spec moves to the be home
│   │   ├── playwright.config.ts [D] — renamed away (P3-E2E)
│   │   ├── playwright.focused.config.ts [D] — deleted (P3-E2E); its specs are `specs-<browser>` projects of the real-corpus config
│   │   ├── tests/e2e/browser-progress.spec.ts, tests/e2e/playwright-owned-server.spec.ts [E] — named runner ayokoding-web-fe-e2e:test:e2e; joined to the real-corpus testMatch (P3-E2E)
│   │   ├── tests/e2e/steps/**/*.steps.ts [E] — browser steps; `@scenario` lines for the fe-bound files; steps of moved scenarios leave for the be home (P3-E2E)
│   │   ├── tests/e2e/steps/localdev.steps.ts [E] — process-boundary bindings for the unreadable-corpus scenario (P3-Corpus) and the invalid-origin scenario (P5-Discovery)
│   │   ├── tests/e2e/design/*.spec.ts, support/design-parity.ts [N] — test-support capture and structural checks for the design-parity harness, with no Unit or Integration adapter; the pixel comparison runs as `parity pixel-diff` from apps/ayokoding-web (P6-Harness)
│   │   ├── README.md [E] — states the test-support reason for the design-parity harness (P6-Harness)
│   │   └── project.json, package.json, oxlint.json, tsconfig.json [E] — targets typecheck, lint, test:quick (typecheck, lint, test:behaviour:coverage), test:e2e, test:behaviour:coverage, test:e2e:ui, test:e2e:report, deps:audit (P3-E2E); test:e2e:design-parity added (P6-Harness); test:integration is not declared (no Integration adapter); per-layer and aggregate coverage targets are retired (`target-naming-rules.md`, line 12); the Dedicated E2E target set is `test:e2e` and `test:behaviour:coverage` (`mandatory-targets-summary-matrix.md`, line 15)
│   ├── ayokoding-web-be-e2e/ [N] — dedicated E2E project for the HTTP boundary (P3-E2E, P7-Crawl); no Unit or Integration adapter
│   │   ├── project.json, package.json, tsconfig.json, oxlint.json, README.md [N] — the same target set as the fe home, with test:e2e running the fixture then the real-corpus config (P3-E2E); test:e2e:ui and test:e2e:report retargeted to the real-corpus config
│   │   ├── playwright.real-corpus.config.ts, playwright.fixture.config.ts [N] — two configs in P3-E2E, each with one `bdd-http` project and its own bddgen outputDir, run serially by `test:e2e` (fixture, then real-corpus); the real-corpus switch is removed in P3-Corpus; the `http-specs` project joins the fixture config in P5-Surfaces (P3-E2E, P3-Corpus, P5-Surfaces)
│   │   ├── playwright.unavailable-catalog.config.ts [N] — created in P5-Cache with its first `@fixture-unavailable` scenario; `test:e2e` then runs three configs (fixture, unavailable-catalog, real-corpus) (P5-Cache)
│   │   ├── tests/e2e/htmx-fragments.spec.ts [N] — stays in the fe home's specs-chromium project and the fe fixture config until P5-Surfaces; moved to the be home by git mv and rewritten as request-level tests in P5-Surfaces (P5-Surfaces)
│   │   ├── tests/e2e/steps/**/*.steps.ts, tests/e2e/support/*.ts [N] — HTTP steps, `@scenario` lines for the be-bound files, crawler (P3-E2E, P7-Crawl)
│   │   └── fixtures/www-url-inventory.json [N] — committed crawl inventory that the gap report reads (P3-Inventory, regenerated in P7-Crawl)
│   ├── ayokoding-www-be-e2e/, ayokoding-www-fe-e2e/ — unchanged here
│   └── ayokoding-www/ — unchanged here; its redirect modules are read once by the recorded Node export command (P3-Inventory)
├── specs/apps/ayokoding/web/behaviours/
│   └── parity-tools/parity-tools.feature [N] — two scenarios (P3-Inventory) and the pixel-diff scenario (P6-Harness), each bound at Unit (`tests/bdd`), Integration (`tests/bdd-integration`), and E2E (the fe home's `parity-tools.steps.ts`); fixtures under `apps/ayokoding-web/tests/fixtures/parity-tools/`
│   └── parity-tools/README.md [N] — the annotated index of the feature, linked from `behaviours/README.md` (P3-Inventory)
│   ├── content/content-tree-routes.feature [N] — new, be home (P4-Tree, C2)
│   ├── content/content-rendering-http.feature [N] — moved scenarios, be home (P3-E2E)
│   ├── content/content-rendering.feature [E] — browser scenarios stay; fe home
│   ├── navigation/url-compatibility.feature [N] — new, be home (P4-Redirects; P7-Crawl adds three scenarios)
│   ├── navigation/routes-and-navigation-http.feature [N] — moved scenarios and the fixture-only split, be home (P3-E2E)
│   ├── navigation/routes-and-navigation.feature [E] — browser scenarios stay; fe home
│   ├── navigation/entry-pages-http.feature [N] — new, be home (P5-Surfaces)
│   ├── navigation/entry-pages.feature [N] — new, fe home (P5-Surfaces)
│   ├── discovery/discovery-documents.feature [E] — wholly HTTP, be home (P5-Discovery)
│   ├── discovery/http-caching.feature [N] — new, be home (P5-Cache)
│   ├── search/search-http.feature [N] — moved scenario (P3-E2E) and the Indonesian scenario (P4-Search), be home
│   ├── search/search.feature [E] — browser scenarios and the real-corpus scenario (P4-Search), fe home
│   ├── local-development/local-development-http.feature [N] — moved and AC-13 HTTP scenarios, be home (P3-E2E, P3-Corpus)
│   ├── local-development/local-development.feature [E] — browser scenarios, the unreadable-corpus scenario (P3-Corpus), and the invalid-origin scenario (P5-Discovery), fe home
│   └── README.md files [E] — annotated indexes for each domain folder and behaviours/README.md, which states the nine-file and fe split (P3-E2E and each unit that adds a file)
├── specs/apps/ayokoding/web/architecture.md [E] — as-built content tree, caching, origin, e2e homes (each unit)
├── repo-config.yml [E] — replace the `ayokoding-web-e2e` project entry with the two new homes; behaviour level globs if a new home needs them (P3-E2E)
├── .github/workflows/non-product-full-quality.yml [E] — project list names the new homes (P3-E2E)
├── .github/workflows/pr-quality-gate.yml [E] — comment names only (P3-E2E)
├── docs/reference/{web-sites,monorepo-structure,gate-inventory}.md [E] — 3191 owners, project inventory, gate rows (P3-E2E)
├── apps/README.md [E] — annotated index (P3-E2E)
├── package.json, package-lock.json [E/G] — workspace rename, new workspace (P3-E2E)
├── (any other file the retired-name search of P3-E2E finds for the old project name; at the audit revision only the files above name it) [E]
└── plans/{README.md,in-progress/README.md} [E] — index and plan-order wording (this amendment)
```

No `libs/ex-bdd` subtree, no `UPSTREAM.md` import record, no Elixir toolchain action, and no
`.github/actions/setup-elixir` appear anywhere: the Go lane reuses the existing
`.github/actions/setup-go` and the `lang:go` detection already in `pr-quality-gate.yml`.

### More Detail

The Go module shape bounds the initial new-app family; inventory `ayokoding-cli`'s `project.json`
targets before writing the new `project.json`. Existing-app test paths in the tree are bounded by
the current unit tree and the two named tool data consumers: discover them with
`rg --files apps/ayokoding-www/tests/unit` and the current `data` module imports, then record
exact paths. Do not create speculative helpers outside those families. The only cross-app source
access is read-only content/manifests/assets; both apps import shared data from `libs/`, not one
another's executable modules.

The new data library gets its own three-entry specification corpus, with validation/provenance
behavior and adapter tests; it is not an excuse to add product runtime logic to a JSON library.
Library code/test targets use the capabilities that actually exist. The app project declares a
dependency on `ayokoding-data` and the read-only shared-source families; cache inputs include
source corpus/manifests, new Gherkin, shared JSON, `go.mod`/`go.sum`, and JS lockfiles so
shared-source changes invalidate proof. Do not add a reverse dependency that forces existing
course plans to wait for the rewrite or run the Go server before that project has landed.

No deployment workflow, environment branch, Vercel resource, container stack, production config,
or changes to files in other repositories. The local quality-lane changes exist only so a PR cannot
silently skip new Go projects — the `lang:go` tag and `setup-go` action already exist, so this
is registration, not new machinery. Existing scheduled runtime-test selection is updated only
where the existing test contract requires it; it introduces no release/deploy job.

## Concrete rules and documentation impact

Only `ose-public` changes. The rules-propagation transaction has these inputs:

| Input                                                                                                                                                                                     | Narrow canonical home                                                                                 | Enforcement disposition                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| This app explicitly selects Go stdlib + htmx instead of the new-backend F# default; `go test`, godog, golangci-lint, nilaway, and browser-helper TypeScript checks are the adopted tools. | Repository adapter and adopter decisions; `repo-config.yml` mirrors only the project/stack inventory. | Gated by named project targets and the existing Go language lane.                      |
| `ayokoding-data` is a language-neutral shared-data package consumed by TypeScript and Go readers.                                                                                         | Library naming section in the monorepo reference and the repository adapter's local decisions.        | Unenforced by decision; review the named exception, without changing unrelated naming. |
| Native Go BDD bindings must provide verified expanded identities and a real 99% Unit coverage gate via the coverage-gate script.                                                          | Existing BDD/coverage enforcement and its documented adapter contract.                                | Gated by `behaviour-coverage.mjs` and the coverage-gate script using godog bindings.   |
| New local listener uses 3102 and test listener 3191, with existing port precedence rules.                                                                                                 | `docs/reference/web-sites.md` owner table; no duplicate global port policy.                           | Existing review disposition plus new Unit configuration and coexistence tests.         |
| No vendored engine is imported; godog/goldmark/bluemonday/yaml are pinned module dependencies.                                                                                            | App `go.mod`/`go.sum`; no root licensing-notice change for vendored code.                             | Existing licensing policy; dependency-pin review.                                      |

Execution freezes each statement, scans the whole rules surface for conflicts, places each on the
narrowest home, updates enforcement in the same unit, records covered/gated/unenforced disposition,
generates harness mirrors only if their canonical input changes, verifies the resulting surfaces,
and runs the rules quality gate. Do not copy BeaverNest governance or agent files wholesale.

Docs Propagation accompanies every delivery unit that changes an app/library README, architecture,
specification, owner inventory, local port, or licensing fact. The authoritative architecture updates
only when the corresponding implementation exists; the initial planned-status text is replaced
with the actual as-built boundary in that same unit.

## Delivery boundaries and recovery

**Amendment 2026-11-28.** After the three units already merged, the parity program adds the natural
units named in the [delivery checklist](../delivery.md#amendment-2026-11-28-parity-phases-3-to-7): corpus
default, e2e homes, crawl inventory, content tree, redirects, search, site surfaces, discovery,
caching, nine design units (five before the Phase 6 gate and four fix units after the owner review of 2026-12-01), the parity crawl, and the real-corpus browser suite. Each is one branch and
one pull request whose merged `main` is deployable: no unit connects the app to a production entry
point, so no production feature flag is needed, and an unfinished design family keeps the previous
styles until its unit merges. The old app is never edited by a unit, so reverting any unit leaves the
old site exactly as it was. The paragraphs below describe the original three units and still hold.

Use natural coherent units: Go harness plus shared datasets; the complete local app plus its
tests/specs/docs; and final parity/hardening. The app's domain packets may be implemented
concurrently inside its cohesive unit, but a partially bound corpus or failing runtime suite
does not merge as a scaffold. The new application is not connected to any production entrypoint.
No production feature flag or rollout is needed because this plan exposes no production route,
environment branch, or deploy trigger.

If a slice fails, stop at its TDD packet and repair the owning boundary. Keep the last passing
catalog/data behavior; never hide an error with a skip, retry, timeout increase, or weakened test.
If goldmark cannot satisfy the locked dependency on the host, diagnose the documented module and
toolchain requirements; do not silently switch to a Node runtime renderer.

To abandon local runtime use, stop the HIPPO-owned Go service and keep using the existing app.
No content/progress migration needs rollback. To revert a shared-data extraction after delivery,
revert that complete coherent commit/PR with its old-app adapters, data, tests, and inventories;
never remove shared JSON while leaving either consumer pointing at it. The content source is not
rewritten by this plan and must not be reset to a historical snapshot.

No rollback command kills an unrelated port listener, deletes another worktree's files, or resets
main. Worktree/branch cleanup follows the repository's proof-gated cleanup workflow after delivered
head verification, not a guessed plan completion date.
