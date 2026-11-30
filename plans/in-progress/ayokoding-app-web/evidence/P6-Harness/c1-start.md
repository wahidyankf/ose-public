# C1 start: P6-Harness

- Worktree: `worktrees/ayokoding-app-web` (the one worktree this plan declares). Branch `ayokoding-web-p6-harness`,
  based on `origin/main` at `6d9ade568`.
- Main commits since the last unit (P5-Cache, merged at `a2d6d376b`), read in full:
  - `620f6bd23` docs(governance): hand the user only the steps that need the user (#803). Governance text only.
  - `422aeb5fd` docs(social): add week 53 update and infrastructure naming rule (#805). No ayokoding-web or spec change.
  - `2903d3b89` chore(hippo): repin HIPPO from v0.13.4 to v0.14.0 (#804). `hippo.lock` only. This is the HIPPO release
    the runs below use (`./hippo run --help` lists the `--lease-port` and `--tag` flags of this release).
  - `6d9ade568` docs(plans): record the Phase 5 gate for the ayokoding web plan (#806).
- Diff check: `git diff --stat a2d6d376b 6d9ade568` over `apps/ayokoding-web`, `apps/ayokoding-web-fe-e2e`,
  `apps/ayokoding-www`, and `specs` is empty. No change in the inventory, the redirect export, or the old app since P5.
- Delivery Branch Inventory: the row `ayokoding-web-p6-harness, -p6-shell, -p6-content, -p6-learn, -p6-pages` is
  `planned`. It already names this branch, so no row was appended. Its status change belongs to C6, which the coordinator
  runs.
- Reconciled with the ledger: the P6-Harness checklist names the old app on 3101, the new app on 3191, and the fe home's
  target. The Phase 6 tech-docs (006, 008) match these names.
- Old-app start: the plan's manual recipe (`hippo run --class service ... next-with-port.mjs dev ... 3101`) exits on
  Next.js's upgrade reminder on the first start. The retry starts it. Its side effects (`apps/ayokoding-www/next-env.d.ts`
  rewritten, `apps/ayokoding-www/AGENTS.md` created) were reverted after each run, and the old app's tracked tree matches
  `origin/main` again.
