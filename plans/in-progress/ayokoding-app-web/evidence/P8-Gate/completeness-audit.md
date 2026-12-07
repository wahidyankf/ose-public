# Preliminary execution-completeness audit (2026-12-07, round-2 batch-3)

Scope: every approved AC in `prd.md`, traced to delivered artifacts and proof on `main` at
`a4f01e14b` (proof tree `7b892ebd3`, byte-identical). Batch-3 proof (`evidence/P8-Testers-Round2/proof-run.md`,
11/11 green) re-proved the whole app on the final tree; per-phase evidence anchors each AC's history.
Tester defects: 32 items triaged (`delivery.md`, "P8 tester retest findings, round 2"); 7 fixed (AYB-117 to
AYB-123), 20 decided without code, 4 rejected/disproven/kept, 1 open owner question (B-1, menu naming).

| AC    | Behaviour                                                    | Delivered artifact                                                              | Proof (final tree)                                                                          |
| ----- | ------------------------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| AC-01 | Both apps run together                                       | P4 both-apps-run; parity harness owns both servers                              | Parity steps 10-11 green (old+new served)                                                   |
| AC-02 | Shell, locale, theme, nav, keyboard a11y                     | Shell partials, locale menu, mobile sheet, UWT-04 pill rhythm, D74 table region | fe real-corpus 276/275/276; TestCalculatorLandmarks (8)                                     |
| AC-03 | Markdown render (metadata, shortcodes, math, diagrams, copy) | content pipeline, R2D-01 fish-lexer fallback                                    | unit/integration/godog/be/fe green; AYB-123 RED/GREEN                                       |
| AC-04 | URLs, sidebar/TOC/breadcrumbs, prev/next                     | routes, redirects, tree                                                         | godog + be-e2e green; 1352-URL crawl                                                        |
| AC-05 | Search dialog + result/empty/no-match states                 | search template, AYB-122 prompt line                                            | AYB-122 tests; be-e2e http specs; fe green                                                  |
| AC-06 | Catalog, phases, prerequisites, outline, path framing        | catalog/path code, AYB-117 fallback                                             | AYB-117 tests; catalog suites green                                                         |
| AC-07 | Progress (v1 schema, browser-only, recovery)                 | progress.ts, Continue card, AYB-119 resume                                      | TestContract + progress suites green                                                        |
| AC-08 | AI benchmark filters/ranking/dates/notes/URL                 | benchmark dataset + templates                                                   | Suites green; parity within 1% (recheck row 72, batch-3 confirmation)                       |
| AC-09 | Calculator modes/controls/rounding/notes/URL                 | calculator code, AYB-121 regions                                                | Tabs tests; calculator parity rows green                                                    |
| AC-10 | Metadata, sitemap, robots, RSS, missing page                 | discovery docs, AYB-118 sentence                                                | AYB-118 tests (Go + be-e2e); suites green                                                   |
| AC-11 | Strict godog binding, no unused/ambiguous steps              | Step glue + behaviour coverage                                                  | `behaviour coverage validate` exit 0; godog Strict green                                    |
| AC-12 | Independence from live course plans                          | No course-plan dependency in code                                               | DAG inspection (plan-level); no coupling introduced by batch-3 (diff touches app code only) |
| AC-13 | Real corpus default; fixture switch; unreadable stops        | SeedDeps/ResolveConfig                                                          | Integration + be real-corpus/fixture configs green                                          |
| AC-14 | Every page kind at canonical route                           | Content tree + generic route                                                    | content-tree-routes suites green                                                            |
| AC-15 | Old URLs 200/308 chains; trpc 404                            | Redirect table, crawl                                                           | be-e2e inventory (3291) + sitemap (1352) crawls green                                       |
| AC-16 | Landing/browse/tools show real content both locales          | Entry pages, AYB-117 links                                                      | entry-pages suites green                                                                    |
| AC-17 | Whole-corpus locale-scoped search + Indonesian trees         | search index                                                                    | search suites green (incl. Indonesian trees)                                                |
| AC-18 | Configurable valid origin; links use it                      | Site-URL config + tests                                                         | Config tests green                                                                          |
| AC-19 | Caching (304, immutable assets, no-store)                    | cache.go + validators                                                           | http-caching suites green                                                                   |
| AC-20 | Visual design within tolerance or owner-accepted             | Parity harness + exceptions                                                     | Steps 10-11: 233/233 cells, tolerance 1, unmasked + masked                                  |
| AC-21 | be home: HTTP boundary + parity crawl locally                | be-e2e 3 configs                                                                | fixture 40, unavailable-catalog 2, real-corpus 49                                           |
| AC-22 | fe home: one browser owner on real corpus                    | fe-e2e real-corpus config                                                       | chromium 276, firefox 275, webkit 276                                                       |
| AC-23 | Final-name homes; old homes byte-identical                   | Homes renamed in P3; old untouched                                              | Old diff empty at every gate; CI old suites green on #844                                   |

No packet reopened: every AC has final accepted proof on the delivered tree. Checked boxes alone were
not relied on — each row names its suites and evidence.

## Terminal delivered-head audit (workflow-owned)

- Merged PR: [#844](https://github.com/wahidyankf/ose-public/pull/844) (squash `a4f01e14b`)
- Reviewed head: `7b892ebd3525476bdf5f8179bce3020e671753de`; base at merge: `c5738c211`
- Final CI: all required checks green on the merged head (TypeScript integration last, ~2 h); `mergeStateStatus` CLEAN at merge
- Surface proof: batch-3 proof table 11/11 green + design parity 233/233 x2 + gate green + leak pass (0 findings)
- Verdict: PASS. Marked complete on authorized delivery only (archival + cleanup still pending explicit Git authorization).
