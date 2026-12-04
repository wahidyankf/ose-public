# Phase 7 Gate: run record

Base: `origin/main` at `8dcd19f235398ba01bd94c5f8e8e20bcc09a76ff` (PR #826, the merge of `P7-FE`; `P7-Crawl` is PR #825).
Branch `ayokoding-web-p7-gate`. Node 24.16.0 first on `PATH`, `RUFF_NO_CACHE=true`. One HIPPO job at a time, each as
`rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run <target> --skip-nx-cache`.
Logs are sanitized: the worktree path is `<worktree>`, and no home path, scratch path, IP, email, or token remains.

| Step | Command (target)                                                                                        | Exit | Result                                                                                                  | Log                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1    | `ayokoding-web-be-e2e:test:e2e`                                                                         | 0    | fixture 34, unavailable-catalog 2, real-corpus 46 tests passed                                          | `be-e2e.raw.txt`                                                     |
| 2    | `ayokoding-web-fe-e2e:test:e2e`                                                                         | 0    | real-corpus config on the real corpus: 474 passed (chromium, firefox, webkit); fixture config: 9 passed | `fe-e2e.raw.txt`                                                     |
| 3    | `DESIGN_PARITY_MODE=baseline DESIGN_PARITY_TOLERANCE=1 ... ayokoding-web-fe-e2e:test:e2e:design-parity` | 0    | 233 passed, unmasked                                                                                    | `design-parity-run.raw.txt`, `design-parity-report.md`               |
| 4    | the same with `DESIGN_PARITY_MASK=accepted`                                                             | 0    | 233 passed, masked                                                                                      | `design-parity-masked-run.raw.txt`, `design-parity-masked-report.md` |

Retries zero: every Playwright config of both homes sets `retries: 0` (`retries-zero.txt`); no log carries a flaky, retried,
or skipped test. The one `Retry the same command` line in the design-parity logs is the old app's Next.js start-up
reminder, which the config's start loop handles (a start retry, not a test retry; see the config comment). Skips,
sleeps, and quarantine stay at zero.

Design-parity reports against the Phase 6 Gate re-check (`evidence/P6-Gate/recheck-report.md` and
`recheck-masked-report.md`), compared after normalising table padding: the 232 rows, every pixel ratio, region count,
and page height are identical. The only differences are the old app's focus-entry count (old 35 against 36) in the
two calculator minimum-role cells at 375 light, which is the old dev server's own tab order and no pixel or height change.
So the report still matches the owner's recorded decisions (D46a, D46b, and the accepted rows) with no new difference.

Ports 3101, 3102, 3191 are free after the runs; `apps/ayokoding-www/next-env.d.ts`, rewritten by the old dev server, was
restored with `git checkout`. The old-home check is `old-homes-check.txt`.
