# P7-FE: how the e2e scenario mapping was built

`e2e-scenario-mapping.csv` extends `evidence/P0/disposition-ledger.csv` (509 rows, unchanged) with `final_home`,
`final_scenario_title`, and `drop_reason`. `check-e2e-scenario-mapping.py` (tested by
`test_check_e2e_scenario_mapping.py`) enforces the rules below on every run.

## Rules the checker enforces

- The row count equals the old ledger's 509, and every old column of every row is byte-identical to the old row.
- `final_home` is `ayokoding-web-be-e2e`, `ayokoding-web-fe-e2e`, or `dropped`.
- A non-dropped row names a scenario title that exists in a feature file the final home binds: the be home binds the nine
  HTTP-only files, and the fe home binds every other file under `specs/apps/ayokoding/web/behaviours/`.
- A row may be `dropped` only when its source feature is a Next- or tRPC-only one (`backend/`, `build-tools/`, or
  `frontend/content/static-delivery.feature`), and it must name a replacement proof or state that no product outcome is
  removed. Every user-facing row (`frontend/...` except static delivery) is therefore mapped, never dropped.

## Basis of the mapping

- The old ledger records only a destination feature file, and the durable corpus carries fewer, coarser scenarios than
  the 509 old rows (163 scenarios before this unit; Outline examples, per-field checks, and layout checks were folded
  into one scenario each). So `final_scenario_title` names the durable scenario that now carries the old behaviour. Many
  old rows share one title; no durable title was invented to give a row its own.
- `final_home` follows the scenario that carries the row: 72 rows land in the be home (redirects, caching, sitemap, feed,
  HTTP content and search routes, the crawl), 412 in the fe home.
- Old rows whose proof sits in Go unit or integration tests (manifest integrity rules, calculator and benchmark
  arithmetic) point at the nearest durable scenario of the same feature. Old design rows (contrast, target size, overflow,
  label size) point at the nearest scenario; their pixel proof is the design-parity harness of Phase 6 (AC-20).
- The 40 `adapt` rows keep their `adapt` disposition. The tRPC envelope rows of `backend/*` map to their HTTP
  counterparts, and the Next prerender and tRPC-asset rows of `frontend/content/static-delivery.feature` map to the
  server-rendered page (`A lesson page is readable without browser scripts`) and to `The retired RPC interface is not
  served`. They are not dropped, because each has a replacement scenario.

## Dropped rows (25, exactly the ledger's `implementation-only` rows)

| Rows | Old feature                                             | Why it is Next- or tRPC-only                                                      |
| ---- | ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| 2    | `backend/health/health-check.feature`                   | tRPC procedures `meta.health` and `meta.languages`; replacement proof named       |
| 5    | `build-tools/benchmark-reference-generation/...feature` | old marker generator; the new app reads shared data; replacement proof named      |
| 18   | `build-tools/build-workers/build-workers.feature`       | Next build-worker budgeting; the Go build has none; no product outcome is removed |

The 13 other `build-tools` rows (`env-loader` 6, `index-generation` 7) are `adapt` rows and are mapped, not dropped.

## Row counts

| final_home             | Rows |
| ---------------------- | ---- |
| `ayokoding-web-be-e2e` | 72   |
| `ayokoding-web-fe-e2e` | 412  |
| `dropped`              | 25   |
| Total                  | 509  |
