# P6-Learn C4 gates

Gates ran on the final tree, one job at a time through `./hippo run --class ephemeral --resource-tier heavy`. Each
log is sanitised: the repository root is `<repository-path>`, and no home, scratch, or Homebrew path remains.

| Gate                 | Target                                                                       | Log                              | Result                              |
| -------------------- | ---------------------------------------------------------------------------- | -------------------------------- | ----------------------------------- |
| Go web package tests | `go test ./internal/web/...`                                                 | `c4-final-web-unit.raw.txt`      | ok                                  |
| Typecheck            | `ayokoding-web:typecheck`                                                    | `c4-final-typecheck.raw.txt`     | exit 0                              |
| Lint                 | `ayokoding-web:lint` (golangci-lint, nilaway)                                | `c4-final-lint.raw.txt`          | 0 issues, exit 0                    |
| Unit                 | `ayokoding-web:test:unit` with `GOTOOLCHAIN=go1.26.9`, `COVERAGE_MINIMUM=99` | `c4-final-unit.raw.txt`          | coverage 99.3 percent, exit 0       |
| Behaviour            | `ayokoding-web:test:behaviour:coverage`                                      | `c4-final-behaviour.raw.txt`     | 1037 scenarios, no findings, exit 0 |
| Integration          | `ayokoding-web:test:integration` (godog and Go integration)                  | `c4-final-integration.raw.txt`   | both packages ok, exit 0            |
| E2E                  | `ayokoding-web-fe-e2e:test:e2e` on chromium, firefox, webkit, zero retries   | `c4-final-e2e.raw.txt`           | 357 passed, 0 failed, exit 0        |
| Design parity        | `ayokoding-web-fe-e2e:test:e2e:design-parity`, baseline, tolerance 1         | `c4-final-design-parity.raw.txt` | 145 passed, exit 0                  |

Design parity numbers per class are in `final-design-report.md`, and the residual rows are in
`../P6-Harness/design-parity-exceptions.md` (rows P6L-01 to P6L-07). The frontend typecheck and lint gates ran earlier
in `c4-run1-fe-typecheck.raw.txt` and `c4-run1-fe-lint.raw.txt`, both exit 0. They were not run again after the C4
fixes, which change no frontend e2e file.

## Failures found on the first and second runs

The first C4 run (`c4-run1-*`) failed lint, unit, integration, and e2e. The second run (`c4-run2-*`) showed the
remaining failures. Each one has a commit:

- lint: a De Morgan finding in `learn_catalog_test.go`, fixed in `7ed72da13`.
- unit BDD: the catalog grouped an authored category outside the taxonomy under other courses, and the paths pages lacked
  the learning navigation link. Fixed in `7ed72da13` and `d2351f914`.
- integration: the course landing dropped the authored body, so a section body that links its children was not shown
  once on the course page. Fixed in `de819915c`.
- e2e: the reset notice sat outside the reset footer, so the progress island never wrote "Progress reset." Fixed in
  `8b86649da`. The failure was on chromium, firefox, and webkit.
- lint (nilaway): the arc list started from a nil slice. Fixed in `21f03c913`.
- unit coverage: 98.6 percent, below the 99 percent floor. Fixed by `8b9f4c5a6`, which reaches the Learn branches in both
  locales, and reaches 99.3 percent.

## Round two (coordinator review before C6)

The coordinator required every design-parity cell at or below RED before C6. Round two fixed the catalog, the arc
landing, and the path landing, and reran the gates on the final tree. Commits: `b0a29f7be` (catalog sidebar and
breadcrumb), `f9fb0c37d` (arc sidebar), `ad91b0ef5` (path landing syllabus), and `c6ecbef7c` (card, badge, and roadmap
styling). The full design-parity run is `r2-full-145-run.raw.txt`, and its per-cell report is `final-design-report.md`.

| Gate               | Command                                                                  | Result                                                            |
| ------------------ | ------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Design parity      | `ayokoding-web-fe-e2e:test:e2e:design-parity`, baseline, tolerance 1     | 145 passed (144 cells, all at or below RED, plus the matrix test) |
| Unit               | `ayokoding-web:test:unit`, `GOTOOLCHAIN=go1.26.9`, minimum 99 percent    | 99.1 percent, exit 0                                              |
| Integration        | `ayokoding-web:test:integration`, `--skip-nx-cache`                      | both packages ok, exit 0                                          |
| E2E                | `ayokoding-web-fe-e2e:test:e2e`, chromium, firefox, webkit, zero retries | 357 passed, exit 0 (`gate-e2e` log)                               |
| Frontend typecheck | `ayokoding-web-fe-e2e:typecheck`, `--skip-nx-cache`                      | exit 0                                                            |
| Frontend lint      | `ayokoding-web-fe-e2e:lint`, `--skip-nx-cache`                           | exit 0                                                            |

The first integration run was shed by HIPPO after its payload ran (`hippo.limit.pressure-shed`, host swap pressure), so
it was not a test result. It was rerun alone and passed. The first lint run was read from the Nx cache, because its
inputs had not changed; the typecheck and lint rows above are the uncached reruns.

Design parity per class after round two, at or below RED in every cell: Learn home (P6L-01), course catalog (P6L-02),
course landing (P6L-03), paths hub (P6L-04), careers category (P6L-05), arc landing (P6L-06), and path landing (P6L-07).
The residual rows and their height differences are in `../P6-Harness/design-parity-exceptions.md`.
