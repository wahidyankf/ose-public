# C1 start: P6-Fix-Learn

- Worktree: `worktrees/ayokoding-app-web`, the one worktree this plan declares. Branch `ayokoding-web-p6-fix`
  (the name the owner gave for this unit). It is based on `origin/main` at `502dcf234`
  (`docs(plans): record the Phase 6 gate and add the Phase 6 fix units (#817)`). The plan's inventory row and C1
  text name the branch `ayokoding-web-p6-fix-learn`; the inventory row is updated to the real branch name.
- Plan order: C1 says to branch "after `P6-Fix-Shell` is merged". `P6-Fix-Shell` is not merged: `origin/main` has no
  `P6-Fix-Shell` commit, and no committed change on any local branch adds the design-parity mask mode
  (`DESIGN_PARITY_MASK`). The owner's instruction for this run names the base `origin/main` `502dcf234`, so this unit
  starts there. The consequence is recorded in the Blocker section of the unit's final report.
- Commits that landed since the last Phase 6 unit (P6-Learn, merged at `ea3cecfb6`, and P6-Pages, merged at
  `3f886cade`): `7afffca9d` (a security rule for agents) and `502dcf234` (the Phase 6 gate record and the four fix
  units). The diff of `502dcf234` is read in full (10 files, 851 insertions, 36 deletions). It changes plan text,
  the owner decision, the owner review table, the exceptions file, `005` (D26 to D31), and `008`. It changes no code.
  `7afffca9d` changes only agent rules. Nothing on `main` changes the Learn templates, the path model, or
  `progress.ts` after P6-Learn, so the RED below is the state this unit starts from.
- Reconciled with the ledger: the Delivery Branch Inventory row `ayokoding-web-p6-fix-learn` was `planned`. It is
  set to `active` for the real branch name, with the local commits recorded and no push or PR claimed.
- `apps/ayokoding-www` is not modified: `git diff --stat origin/main -- apps/ayokoding-www` prints nothing. The
  untracked `apps/ayokoding-www/AGENTS.md` and the modified `.serena/project.yml` were there before this unit. Neither
  is staged or committed by this unit. The Calc unit's staged `delivery.md` and its `P6-Fix-Calc/c1-start.md` are not
  this unit's files, and this unit does not commit them.
- Serena: the Serena MCP server failed to connect in this session, so no Serena activation was possible. The unit
  reads the code with `grep` and file reads, and records that here.
- Harness: the RED run is `ayokoding-web-fe-e2e:test:e2e:design-parity` with `DESIGN_PARITY_MODE=baseline` and
  `DESIGN_PARITY_TOLERANCE=1`, unmasked, under the harness lock. The mask mode is not implemented, so no masked run can
  be made by this unit (see the Blocker note above).
