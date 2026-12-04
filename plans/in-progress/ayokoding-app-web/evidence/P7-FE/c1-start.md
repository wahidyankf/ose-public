# P7-FE C1: start

- Branch `ayokoding-web-p7-fe`, cut from `origin/main` at `92094e52256d101faec62cc271384db10f4004ed` (PR #825, `P7-Crawl`
  delivered). It is appended to the Delivery Branch Inventory (the `planned` row becomes `delivery`, `active`).
- Reconciliation: the only commit that landed since the last unit's start (`460b670ce`) is #825 (55 files: the crawl
  gate, its TypeScript adapter, the inventory under the be home, three scenarios in
  `navigation/url-compatibility.feature`, and the P7-Crawl evidence). Its diff changes no file of the fe home, no step of
  AC-22, and none of `apps/ayokoding-www*` or `specs/apps/ayokoding/www` (`git diff --stat 460b670ce..origin/main` over
  those paths prints nothing). The plan, the ledger, and the inventory of old URLs need no reconciliation for it.
- The old site code is untouched: `git status` shows no change under `apps/ayokoding-www*` except the untracked local
  `apps/ayokoding-www/AGENTS.md`, which this unit never commits, and `.serena/project.yml`, which this unit never
  commits either. No `next-env.d.ts` was regenerated, because this unit never starts the old app.
- The old scenarios are read-only input: the 509 rows of `evidence/P0/disposition-ledger.csv` (444 `retain`, 40
  `adapt`, 25 `implementation-only`), whose `source_feature` paths name the old `specs/apps/ayokoding/www` features of
  `ayokoding-www-fe-e2e` and `ayokoding-www-be-e2e`.
- Local state before the unit: `ayokoding-web-fe-e2e:test:e2e` passes on the unmodified base (`gate-fe-e2e-baseline.raw.txt`:
  465 real-corpus tests across chromium, firefox, and webkit, then 9 fixture tests).
- Finding at the start: `playwright.real-corpus.config.ts` still selects `not @fixture and not @fixture-until-p4-search`,
  although no `@fixture-until-*` tag remains in `specs/apps/ayokoding/web/` (`gate-grep.txt`). `P7-FE` removes the stale
  clause in its GREEN step.
- Finding at the start: `evidence/P3-E2E/fixture-scenarios.md` lists 5 scenarios, but the corpus now carries 10
  `@fixture` scenarios (two also carry `@fixture-unavailable`), three of them in fe-home files. The unit corrects the
  file (see the confirm step).
