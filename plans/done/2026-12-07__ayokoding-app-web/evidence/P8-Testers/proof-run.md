# P8 tester round 1, batch 2: proof run

Unit `ayokoding-web-p8-testers-2`. Base: `origin/main` at `60b2ebe0e0d62d73d0c81bd7e0c8b25dc57623b2` (batch 1; it did not move
during the unit). Code head: `0a5ffd389fa1e6d30e2419294b266cbfa00df0da` (the plan commit that follows adds only plan, tech-docs,
and evidence paths). Node 24.16.0 first on `PATH`, `RUFF_NO_CACHE=true`. One HIPPO job at a time, each as
`rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run <target> --skip-nx-cache` (the
behaviour coverage check as `./rhino behaviour coverage validate`). Logs are sanitized: the worktree is `<worktree>`, and no home
path, scratch path, IP, or token remains; the Next.js dev-server upgrade notice the old app printed is replaced by
`[next dev-server upgrade notice removed]` and was not acted on.

The unit last changed `apps/ayokoding-web` in commit `345556206`; the final commit `0a5ffd389` changed only
`apps/ayokoding-web-fe-e2e/tests`. Steps 1 to 5 and the typecheck and lint of `ayokoding-web` and `ayokoding-web-be-e2e` ran at
`345556206`, and no file of those projects changed afterwards. Steps 6 to 11 and the fe-e2e typecheck and lint ran at `0a5ffd389`.

| Step | Target                                                                                                  | Exit | Result                                                                                                        | Log                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1    | `ayokoding-web:test:quick`                                                                              | 0    | unit coverage total 99.9 percent (floor 99), vitest 349 passed, behaviour coverage 937 scenarios, no findings | `test-quick.raw.txt`                                                 |
| 2    | `ayokoding-web:build`                                                                                   | 0    | built                                                                                                         | `build.raw.txt`                                                      |
| 3    | `ayokoding-web:test:integration`                                                                        | 0    | bdd-integration and tests/integration ok                                                                      | `test-integration.raw.txt`                                           |
| 4    | `ayokoding-web:test:e2e` (godog)                                                                        | 0    | e2e adapter ok                                                                                                | `test-e2e.raw.txt`                                                   |
| 5    | `ayokoding-web-be-e2e:test:e2e`                                                                         | 0    | fixture 40, unavailable-catalog 2, real-corpus 47 passed                                                      | `be-e2e.raw.txt`                                                     |
| 6    | `ayokoding-web-fe-e2e:test:e2e`                                                                         | 0    | real-corpus config on the real corpus: 822 passed (chromium, firefox, webkit); fixture config: 75 passed      | `fe-e2e.raw.txt`                                                     |
| 7    | `typecheck` of `ayokoding-web`, `ayokoding-web-be-e2e`, `ayokoding-web-fe-e2e`                          | 0    | three targets, each exit 0                                                                                    | `typecheck.raw.txt`                                                  |
| 8    | `lint` of the same three projects                                                                       | 0    | three targets, each exit 0; two baseline `unicorn/no-useless-spread` warnings in fe-e2e                       | `lint.raw.txt`                                                       |
| 9    | `./rhino behaviour coverage validate`                                                                   | 0    | every scenario bound, no findings                                                                             | `behaviour-coverage.raw.txt`                                         |
| 10   | `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1 ... ayokoding-web-fe-e2e:test:e2e:design-parity` | 0    | 233 passed, unmasked                                                                                          | `design-parity-run.raw.txt`, `design-parity-report.md`               |
| 11   | the same with `DESIGN_PARITY_MASK=accepted`                                                             | 0    | 233 passed, masked                                                                                            | `design-parity-masked-run.raw.txt`, `design-parity-masked-report.md` |

The first full fe-e2e run (at `345556206`) exited 1 with 816 passed and 3 failed: the dark-theme contrast step of "A selected
theme survives a reload" on Firefox and WebKit (a colour transition was still running when the audit measured) and the AYB-114
catalog title step on WebKit (a per-title round trip hit the 15 s timeout). Both were fixed at the root cause in commit
`0a5ffd389` (see `red-green.txt`), and the full suite was then run again with every test passing. The first log is kept as
`fe-e2e-first-run.raw.txt`. `ayokoding-web:test:quick` also failed once earlier in the unit, at the godog unit contract, when
Prettier re-wrapped a CSS value that a unit step matched as raw text; commit `345556206` fixed the step.

Retries zero: every Playwright config of the new home sets `retries: 0` (fe-e2e fixture, real-corpus, design-parity; be-e2e
fixture, real-corpus, unavailable-catalog), and no config changed in this unit. No log of the final runs carries a flaky,
retried, or skipped test. Skips, sleeps, and quarantine stay at zero. The upgrade-notice marker in the design-parity logs is the
old app's start-up reminder, handled by the config's start loop (a start retry, not a test retry).

Design parity against batch 1: `design-parity-vs-batch1.txt` and `design-parity-masked-vs-batch1.txt` list every row whose pixel
ratio moved by 0.01 or more, or whose height, structure text, or status changed. No row rose by more than 0.0005. The course
catalog rows at 375, 768, and 1280 improved (pixel ratio down by 0.024 to 0.209, and the page height now within 0.1 percent of the
old page instead of about 0.5 percent), from the DWT-012 title typography. The calculator minimum-role rows listed differ only in
the OLD page's focus-entry count (35 and 36 alternate between runs of the unchanged old app); the new page's count did not change.
The harness, its masks, tolerance, and bars are unchanged, and no new design exception is needed.

Old homes: this unit changed no file under `apps/ayokoding-www*`. `old-homes-check.txt` is the batch 1 record of the old
`ayokoding-www-be-e2e` and `ayokoding-www-fe-e2e` homes against the P3 state.
