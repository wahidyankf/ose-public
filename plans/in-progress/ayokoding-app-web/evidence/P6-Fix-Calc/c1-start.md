# P6-Fix-Calc C1 start

Unit: `P6-Fix-Calc`. Worktree: `<repository-path>/worktrees/ayokoding-app-web`, the single worktree of this plan.

## Branch

- Branch in use: `ayokoding-web-p6-fix`, created from `origin/main` at `502dcf234`. The owner's instruction names this
  branch because one checkout is shared with the `P6-Fix-Learn` unit. The plan's C1 text names
  `ayokoding-web-p6-fix-calc`; the inventory row for `P6-Fix-Calc` is updated to the branch actually used.
- Remote: `origin/main` equals the local `HEAD` (`502dcf23424f0a210b70a98750b36a8b9082b9bc`) after `git fetch origin main`.
- No push and no pull request for this unit, by owner instruction.

## Commits on main since the P6-Pages merge (`3f886cade`)

Two commits landed after the merge of `P6-Pages` (PR #815). Both are documents and governance only.

| Commit      | Subject                                                              | Reconciled into this unit                                               |
| ----------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `7afffca9d` | `docs(security): forbid agent access to production data stores`      | None for code. It binds the agents: no production data-store access.    |
| `502dcf234` | `docs(plans): record the Phase 6 gate and add the Phase 6 fix units` | The owner decision, decisions D26 to D31, the four fix units, and rows. |

The full diff of both commits was read: 26 files, 937 insertions and 51 deletions. The
`P6-Fix-Calc` parts used are the unit text in `delivery.md`, D26 to D31 in `tech-docs/005`, the five scenario rows in
`tech-docs/008`, the six exception rows in `design-parity-exceptions.md`, and the owner decision and review table in
`evidence/P6-Gate/`.

`git diff 3f886cade origin/main -- apps/ayokoding-www` is empty. `apps/ayokoding-www` is unmodified.

## Dependencies and blockers found at C1

1. **`P6-Fix-Shell` is not merged.** Its harness mask mode (`DESIGN_PARITY_MASK=accepted`, D27) and
   `evidence/P6-Fix-Shell/accepted-masks.md` do not exist on `main`. The unit's masked closing runs need that mask mode.
   Its unmasked runs, RED and GREEN, do not. Without the mask, the accepted rows P6S-01, P6S-04, P6S-05, and P6P-03
   differ on every page, so no cell can reach a ratio of `0.000000`. See the recorded consequence in the final report.
2. **`P6-Fix-Learn` is not merged.** Its files are the Learn pages, their CSS sections, and `evidence/P6-Fix-Learn/`.
   This unit does not read or edit any of them. The other unit is active in the same checkout at the time of C1.
3. The Serena MCP server did not connect in this session, so no Serena activation was possible. Repository files were
   read directly.

## Working tree at C1

- `.serena/project.yml` is modified and `apps/ayokoding-www/AGENTS.md` is untracked. Both pre-date this unit, and both
  stay out of every staged path.
- `apps/ayokoding-www/next-env.d.ts` is restored after every harness run (the dev server rewrites it).

## Verdict

C1 is complete. The branch is at the `origin/main` head. The reconciliation found no code change that alters this
unit's plan, but it found blocker 1, and the unit proceeds with the unmasked steps and records the masked dependency.
