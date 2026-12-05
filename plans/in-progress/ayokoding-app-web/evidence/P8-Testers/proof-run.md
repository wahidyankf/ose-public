# P8 tester round 1, batch 1: proof run

Unit `ayokoding-web-p8-testers-1`. Base: `origin/main` at `01694844541b5092105d3645873ed62419737bda`. Code head: `a862e92cf91ae5292fe1808e6bf6b814c9ade5ab`
(the plan commit that follows adds only plan, tech-docs, and evidence paths). Node 24.16.0 first on `PATH`,
`RUFF_NO_CACHE=true`. One HIPPO job at a time, each as
`rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run <target> --skip-nx-cache`
(the behaviour coverage check at the standard tier). Logs are sanitized: the worktree is `<worktree>`, and no home path,
scratch path, IP, or token remains; the one Next.js dev-server upgrade notice the old app printed is replaced by
`[next dev-server upgrade notice removed]` and was not acted on.

| Step | Target                                                                                                  | Exit | Result                                                                                                           | Log                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1    | `ayokoding-web:test:quick`                                                                              | 0    | unit coverage total 99.9 percent (floor 99), vitest 313 passed in 10 files (statements 99.79, lines 100 percent) | `test-quick.raw.txt`                                                 |
| 2    | `ayokoding-web:build`                                                                                   | 0    | built                                                                                                            | `build.raw.txt`                                                      |
| 3    | `ayokoding-web:test:integration`                                                                        | 0    | bdd-integration and tests/integration ok                                                                         | `test-integration.raw.txt`                                           |
| 4    | `ayokoding-web:test:e2e` (godog)                                                                        | 0    | e2e adapter ok                                                                                                   | `test-e2e.raw.txt`                                                   |
| 5    | `ayokoding-web-be-e2e:test:e2e`                                                                         | 0    | fixture 40, unavailable-catalog 2, real-corpus 47 passed                                                         | `be-e2e.raw.txt`                                                     |
| 6    | `ayokoding-web-fe-e2e:test:e2e`                                                                         | 0    | real-corpus config on the real corpus: 750 passed (chromium, firefox, webkit); fixture config: 12 passed         | `fe-e2e.raw.txt`                                                     |
| 7    | `./rhino behaviour coverage validate`                                                                   | 0    | every scenario bound, no findings                                                                                | `behaviour-coverage.raw.txt`                                         |
| 8    | `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1 ... ayokoding-web-fe-e2e:test:e2e:design-parity` | 0    | 233 passed, unmasked                                                                                             | `design-parity-run.raw.txt`, `design-parity-report.md`               |
| 9    | the same with `DESIGN_PARITY_MASK=accepted`                                                             | 0    | 233 passed, masked                                                                                               | `design-parity-masked-run.raw.txt`, `design-parity-masked-report.md` |

Retries zero: every Playwright config of the new home sets `retries: 0` (fe-e2e fixture, real-corpus, design-parity; be-e2e
fixture, real-corpus, unavailable-catalog). No log carries a flaky, retried, or skipped test. Skips, sleeps, and
quarantine stay at zero. The one `Retry the same command` line in the design-parity logs is the old app's start-up
reminder, handled by the config's start loop (a start retry, not a test retry).

Design parity against the Phase 7 gate reports: `design-parity-vs-p7.txt` and `design-parity-masked-vs-p7.txt` list every
row whose pixel ratio moved by 0.01 or more, whose height or structure changed, or whose height differs by more than 1
percent. The harness, its masks, tolerance, and bars are unchanged. The rows that rose are the course landing, section index,
and lesson at 768 and 1280 (D50) and the empty search dialog at 768 (DWT-005), both recorded in
`evidence/P6-Harness/design-parity-exceptions.md`. The calculator, AI benchmark, and landing rows fell. The localized
language-menu rows are back to 0.000000 after commit `a862e92cf`.

Old homes: `old-homes-check.txt` (the old `ayokoding-www-be-e2e` and `ayokoding-www-fe-e2e` homes are identical to the
recorded P3 state; no file changed since the base).
