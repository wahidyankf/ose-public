# Run index: P6-Harness

Every run went through HIPPO (`rtk ./hippo run --class <class> --resource-tier <tier> --disk-path . -- ...`), one job at a
time. The status is the Nx or Go result shown in each log. The HIPPO completion notice can report exit 0 for a failed
Nx job, so the exit column comes from the log's final status line, not from the notice.

| Log (under this folder)                | Command (target or step)                                                                  | Exit | Notes                                                                                           |
| -------------------------------------- | ----------------------------------------------------------------------------------------- | ---: | ----------------------------------------------------------------------------------------------- |
| `c3-red-unit-go.raw.txt`               | `ayokoding-web:test:unit`, before GREEN                                                   |    1 | Five Go assertions fail; the noise-tolerance guard passes on the empty stub.                    |
| `c3-red-unit-godog.raw.txt`            | `ayokoding-web:test:unit`, Unit godog bound, before GREEN                                 |    1 | `pixel-diff exited 2: parity: unknown subcommand "pixel-diff"`.                                 |
| `c4-green-unit.raw.txt`                | `ayokoding-web:test:unit`, after GREEN                                                    |    0 | Coverage 99.1% against the 99% minimum.                                                         |
| `c4-green-unit-coverage-func.txt`      | `go -C apps/ayokoding-web tool cover -func=coverage/unit.out`                             |    0 | Per-function coverage; the pixel functions are 100%, `runPixelDiff` 96.9% before the last test. |
| `c4-test-quick.raw.txt`                | `ayokoding-web:test:quick` (typecheck, lint, test:unit, test:unit:browser, behaviour)     |    0 | Lint 0 issues; behaviour check 1,032 scenarios, no findings.                                    |
| `c4-build.raw.txt`                     | `ayokoding-web:build`                                                                     |    0 | Build target (cache hit on the second job).                                                     |
| `c3-red-integration-undefined.raw.txt` | `ayokoding-web:test:integration`                                                          |    1 | Dynamic RED: 5 undefined pixel steps in strict mode; 128 of 129 scenarios pass.                 |
| `c4-fe-typecheck.raw.txt`              | `ayokoding-web-fe-e2e:typecheck`                                                          |    0 | `tsc --noEmit`.                                                                                 |
| `c4-fe-lint.raw.txt`                   | `ayokoding-web-fe-e2e:lint`                                                               |    0 | One pre-existing warning in `playwright.fixture.config.ts`, not in this change.                 |
| `c3-red-e2e-undefined.raw.txt`         | `ayokoding-web-fe-e2e:test:e2e`                                                           |    1 | Dynamic RED: `bddgen` reports `Missing step definitions: 5`; no browser suite runs.             |
| `c4-design-parity-matrix-run.raw.txt`  | `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=matrix`                |    0 | 145 passed; the page-class matrix assigns every inventory URL.                                  |
| `noise-floor-run.raw.txt`              | `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=noise`                 |    0 | 145 passed on the rerun. The first run's failure is in `noise-floor-first-run.md`.              |
| `baseline-run.raw.txt`                 | `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=baseline`, tolerance 1 |    0 | 145 passed; the rows are in `baseline-report.md`.                                               |
| `pixel-diff-help.raw.txt`              | `go -C apps/ayokoding-web run ./cmd/parity pixel-diff --help`                             |    0 | Reality check of the subcommand.                                                                |

The owned servers for each design-parity run were started and stopped by Playwright's webServer. After every run the
ports 3101 and 3191 had no listener. The old app's dev server rewrites `apps/ayokoding-www/next-env.d.ts` and creates
`apps/ayokoding-www/AGENTS.md`; both were reverted after each run, and the old app's tracked tree matched `origin/main`.

## Later runs: taller images, test-time fixtures, search class, baseline rerun

Decisions 1 to 5 of the coordinator's second message. Exit codes come from each log's final status line. Logs that HIPPO
shed, or that stopped on a harness error before any step ran, are kept under a name that says why.

| Log (under this folder)                                   | Command (target or step)                                                             | Exit | Notes                                                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---: | --------------------------------------------------------------------------------------------------------- | ----------------- |
| `c3-red-unit-tall.raw.txt`                                | `ayokoding-web:test:unit`, taller-image tests and step bound, before GREEN           |    1 | Go: five tests fail on `images differ in size`; godog: the taller-image step fails with exit 1.           |
| `c3-red-integration-tall.raw.txt`                         | `ayokoding-web:test:integration`, pixel steps bound at test time, before GREEN       |    1 | 130 scenarios: 129 pass; the taller-image scenario fails with `images differ in size`.                    |
| `c3-red-e2e-tall-attempt1-harness-error.raw.txt`          | `ayokoding-web-fe-e2e:test:e2e`                                                      |    1 | Harness error, not RED: `And` is not exported by playwright-bdd; no step ran.                             |
| `c3-red-e2e-tall-attempt2-harness-error.raw.txt`          | `ayokoding-web-fe-e2e:test:e2e`                                                      |    1 | Harness error: `testInfo` is not a step fixture; no step ran.                                             |
| `c3-red-e2e-tall-attempt3-webkit-scale.raw.txt`           | `ayokoding-web-fe-e2e:test:e2e`                                                      |    1 | Real finding: Desktop Safari uses scale 2, so WebKit screenshots were 80x60. Fixed by a scale-1 context.  |
| `c3-red-e2e-tall-attempt4-reference-error.raw.txt`        | `ayokoding-web-fe-e2e:test:e2e`                                                      |    1 | Harness error: one `page` argument left in a multi-line call; no step ran.                                |
| `c3-red-e2e-tall-attempt5-webserver-timeout.raw.txt`      | `ayokoding-web-fe-e2e:test:e2e`                                                      |    1 | Playwright webServer timed out; an orphaned new-app server was left behind and stopped by PID.            |
| `c3-red-e2e-tall-attempt6-disk-floor.raw.txt`             | `ayokoding-web-fe-e2e:test:e2e`                                                      |    1 | HIPPO `storage-blocked`; disk recovered before the retry.                                                 |
| `c3-red-e2e-tall-attempt7-port-held.raw.txt`              | `ayokoding-web-fe-e2e:test:e2e`                                                      |    1 | Port 3191 held by the attempt-5 orphan; stopped by PID, then rerun.                                       |
| `c3-red-e2e-tall.raw.txt`                                 | `ayokoding-web-fe-e2e:test:e2e`, taller-image steps bound, before GREEN              |    1 | RED: the taller-image scenario fails in chromium, firefox, and webkit with `images differ in size`.       |
| `c4-green-unit-tall.raw.txt`                              | `ayokoding-web:test:unit`, after GREEN                                               |    0 | Coverage 99.1% against the 99% minimum.                                                                   |
| `c4-green-integration-tall-shed1-memory-pressure.raw.txt` | `ayokoding-web:test:integration`                                                     |  n/a | HIPPO `pressure-shed` after the payload ran; no verdict. Rerun below.                                     |
| `c4-green-integration-tall.raw.txt`                       | `ayokoding-web:test:integration`, after GREEN                                        |    0 | `bdd-integration` and `tests/integration` both `ok`.                                                      |
| `c4-fe-typecheck-3-failed-tuple.raw.txt`                  | `ayokoding-web-fe-e2e:typecheck`                                                     |    1 | `Promise.all` and an inferred `string[]` type: fixed with a `[string, string]` tuple.                     |
| `c4-fe-typecheck.raw.txt`                                 | `ayokoding-web-fe-e2e:typecheck`, final                                              |    0 | `tsc --noEmit`. An earlier attempt (unused `Page` import, two `undefined` image types) is not kept.       |
| `c4-fe-lint.raw.txt`                                      | `ayokoding-web-fe-e2e:lint`, final                                                   |    0 | One pre-existing warning in `playwright.fixture.config.ts`, a file this change does not touch.            |
| `c4-test-quick-2.raw.txt`                                 | `ayokoding-web:test:quick` (typecheck, lint, unit, unit:browser, behaviour:coverage) |    0 | Unit coverage 99.1%; `behaviour:coverage` ran as its last step and reports success.                       |
| `c4-build-2.raw.txt`                                      | `ayokoding-web:build`                                                                |    0 | Build target.                                                                                             |
| `c4-design-parity-matrix-run-2.raw.txt`                   | `ayokoding-web-fe-e2e:test:e2e:design-parity`, `DESIGN_PARITY_MODE=matrix`           |    0 | 145 passed. `search page                                                                                  | 0`, unassigned 0. |
| `baseline-run-2-heights-skipped.raw.txt`                  | `DESIGN_PARITY_MODE=baseline`, tolerance 1, heights still skipped                    |    0 | Superseded: 126 height-differing rows were "not compared". Kept as a record.                              |
| `baseline-run-3-storage-blocked.raw.txt`                  | same, rerun                                                                          |  n/a | HIPPO `storage-blocked`; no verdict.                                                                      |
| `baseline-run-3-per-region-exceptions.raw.txt`            | same, heights compared, per-region exceptions                                        |    0 | Superseded: the per-region list was 204,231 rows, too long to review.                                     |
| `baseline-run-4.raw.txt`                                  | `DESIGN_PARITY_MODE=baseline`, tolerance 1, final                                    |    0 | 145 passed. Source of `baseline-report.md` and `design-parity-exceptions.md`.                             |
| `c4-fe-test-e2e-final-shed1.raw.txt`                      | `ayokoding-web-fe-e2e:test:e2e`                                                      |  n/a | HIPPO `pressure-shed`; no verdict.                                                                        |
| `c4-fe-test-e2e-final.raw.txt`                            | `ayokoding-web-fe-e2e:test:e2e`, final                                               |    1 | 270 passed, 15 failed: firefox and webkit `toBe` assertions outside the parity feature (see delivery.md). |

Ports 3101, 3102, and 3191 were checked after each run that started servers. Orphaned servers from earlier shed or timed-out
runs were stopped by their exact PIDs, and each stop was checked with `lsof`. After every run the old app's tracked tree was
reverted (`apps/ayokoding-www/next-env.d.ts`) and `apps/ayokoding-www/AGENTS.md` removed, and `git status` on that path was
empty.
