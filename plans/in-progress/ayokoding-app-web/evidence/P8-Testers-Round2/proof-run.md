# P8 tester round 2, batch 3: proof run

Unit `ayokoding-web-p8-testers-3`. Base: `origin/main` at batch 2 head `b68e69a94` (the worktree
was restored from the handoff bundle onto it; origin/main did not move during the unit). Code head: the
`test:` commit below (the last commit that touches `apps/ayokoding-web`); the final `proof:` commit changes
only plan, tech-docs, spec, and evidence paths. Node 24.16.0 first on `PATH`, `RUFF_NO_CACHE=true`. One HIPPO
job at a time via `./hippo run --class ephemeral --resource-tier heavy --disk-path . -- <cmd>` (typecheck/lint
run at `standard`). Raw logs are the exact command output, sanitized of home paths. Dev port 3814 (3811-3813
belonged to the round-2 testers; those servers are someone else's scratch and were left alone).

## Triage summary

Every round-2 finding was re-validated against its spec, the plan, and the old app source (read only).
Fixed test-first (7): R2-01 (AYB-117), R2-03 (AYB-118), UWT-02 (AYB-119), UWT-04 (AYB-120), UWT-11 (AYB-121),
UWT-12 (AYB-122), R2D-01 (AYB-123). Decided without code change (20 + 1 open question): D61-D88 in
`tech-docs/005-decisions-and-file-impact.md`, with the old-app evidence quoted per decision; B-1 stays an open
owner question. The full triage table is in `delivery.md` ("P8 tester retest findings, round 2"); the RED and GREEN
record per fix is `red-green.txt`.

## Proof table (affected suites only)

| Step | Target                                                                             | Exit | Result                                                                                                                                                                     | Log                                                                                      |
| ---- | ---------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1    | `ayokoding-web:test:quick`                                                         | 0    | PASS (unit 99.9% total ≥ 99% floor + bdd + vitest)                                                                                                                         | step1-test-quick.raw.txt                                                                 |
| 2    | `ayokoding-web:build`                                                              | 0    | PASS                                                                                                                                                                       | step2-build.raw.txt                                                                      |
| 3    | `ayokoding-web:test:integration`                                                   | 0    | PASS (bdd-integration ok 710.630s; integration ok 473.863s; TestContract counts 266 scenarios / 1127 steps verified in the pre-fix full-pretty run of the same suite code) | step3-test-integration.raw.txt                                                           |
| 4    | `ayokoding-web:test:e2e` (godog)                                                   | 0    | PASS (ok 536.610s)                                                                                                                                                         | step4-test-e2e.raw.txt                                                                   |
| 5    | `ayokoding-web-be-e2e:test:e2e`                                                    | 0    | PASS (fixture 40, unavailable-catalog 2, real-corpus 49)                                                                                                                   | step5-be-e2e.raw.txt                                                                     |
| 6    | `ayokoding-web-fe-e2e` real-corpus per browser                                     | 0    | PASS (chromium 276, firefox 275, webkit 276; serial per-browser runs)                                                                                                      | step6-fe-e2e-chromium.raw.txt, step6-fe-e2e-firefox.raw.txt, step6-fe-e2e-webkit.raw.txt |
| 7    | `typecheck` of `ayokoding-web`, `ayokoding-web-be-e2e`, `ayokoding-web-fe-e2e`     | 0    | PASS (all three)                                                                                                                                                           | step7-typecheck.raw.txt                                                                  |
| 8    | `lint` of the same three projects                                                  | 0    | PASS (all three)                                                                                                                                                           | step8-lint.raw.txt                                                                       |
| 9    | `./rhino behaviour coverage validate`                                              | 0    | PASS                                                                                                                                                                       | step9-behaviour-coverage.raw.txt                                                         |
| 10   | `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1 ... test:e2e:design-parity` | 0    | PASS (233/233 cells)                                                                                                                                                       | step10d-design-parity.raw.txt                                                            |
| 11   | the same with `DESIGN_PARITY_MASK=accepted`                                        | 0    | PASS (233/233 cells)                                                                                                                                                       | step11-design-parity-masked.raw.txt                                                      |

Justified scope: no `assets/js` changed (the shell, dialog, progress, swap-focus, and width bundles are
byte-identical), so step 6 runs the full fe-e2e real-corpus matrix (bdd + specs projects) serially per browser
instead of all browsers at once: the devbox OOM-kills three parallel browsers (102 browser-closed failures in the
parallel attempt), while serial runs pass on all three (chromium 276, firefox 275, webkit 276). Firefox and webkit
were installed on the devbox for this run (`npx playwright install firefox webkit`); chromium was already present.
Steps 10-11 (design parity, 233 cells each) cover every pixel this batch moves. `test:quick` (step 1) already
executes the full unit godog corpus (incl. AYB-117 to AYB-123), the vitest suites, and the 99% unit coverage floor;
`test:e2e` (step 4) replays the same corpus against the built binary. Positive counts come from the raw logs.
Local-only accommodations (repo targets unchanged, CI runs defaults): step 3 and step 4 run with
`go test -timeout 50m` because the real-corpus suites need more than the 10-minute default on this slow devbox
(TestContract alone takes 10m40s here; it passes on CI hardware inside the default); step 5's
`$test.setTimeout(60s)` on the sitemap crawl step follows the file's own documented convention (the previous-site
crawl step already carries the identical bound).

Retries zero: every Playwright config of the new home sets `retries: 0`, and no config changed in this unit.

## Raw logs

`<step>-<target>.raw.txt` (sanitized: `<worktree>`/`<home>` placeholders), plus:

- `design-parity-report.md`, `design-parity-masked-report.md` (refreshed for this run)
- `design-parity-mask-report.md`, `design-parity-masked-exceptions.md`, `design-parity-exceptions.md` (harness outputs kept alongside)
- `design-parity-vs-batch2.txt`, `design-parity-masked-vs-batch2.txt` (row comparison against the batch-2 reports)
- `old-homes-check.txt` — only if a file under `apps/ayokoding-www*` changed (the parity dev server touched `apps/ayokoding-www/next-env.d.ts`; reverted, none committed; omitted)
- Supplementary run logs: `step6-fe-e2e-realcorpus.raw.txt` (parallel-browser OOM attempt, superseded by serial per-browser logs), `step10b-design-parity.raw.txt` (232+1 old-server flake, root-caused in the ledger), `step10c-design-parity.raw.txt` (HIPPO memory shed, no verdict; orphans reaped before the final run)
