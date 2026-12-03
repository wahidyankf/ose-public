# C1 start: P6-Fix-Rest

- Worktree: `worktrees/ayokoding-app-web` (the one worktree this plan declares), branch `ayokoding-web-p6-fix`, the
  shared branch of the Phase 6 fix units. Starting HEAD `5c284b0b8` (P6-Fix-Calc closing record), 73 commits ahead of
  `origin/main`. No push, no PR, no staging of `.serena/project.yml` or `apps/ayokoding-www/AGENTS.md` (both already
  present and unrelated).
- Serena: the Serena MCP server failed to connect in this session, so no `activate_project` was possible. Reads used
  `Read`, `grep`, and `git`; the failure is recorded here, not treated as a missing capability.
- Reconciliation with the branch log: the P6-Fix-Shell unit is delivered on this branch up to its C4 box (the AYB-040
  fixture failure) and its closing rows (P6S-02, P6S-03 open). The P6-Fix-Learn unit has committed its progress and
  outcome work (`57ff95080`, `166c012af`, `735b2e4d3`) and its word-budget and README records (`ca96e06cd`,
  `084608c3a`), but no Learn layout row closed (`084608c3a`: "every cell is above 0.000000", and the path landing
  heights still differ). The P6-Fix-Calc unit is closed on this branch (`5c284b0b8`). P6-Fix-Misc has no commits.
- `apps/ayokoding-www` is unmodified on this branch (`git diff --stat origin/main -- apps/ayokoding-www` is empty).
- Bar in force: D32 for page-level rows (height within 1 percent of the old page at 375, 768, and 1280; landmark count
  and heading outline equal, D33 accepted difference aside; pixel ratio recorded and not above the cell's RED). D39
  for component-state rows (the state component's box plus an 8 px margin, ratio `0.000000` under the accepted mask).
- Decision conflicts found at start (raised in the final report, not silently applied):
  - P6C-13: the coordinator's decision ("keep UTC on the Go server") differs from D25 (owner, 2026-12-01) and from
    scenario AYB-062/063, which the merged PR #813 implements (the server writes the UTC instant and text, and the
    browser script rewrites the text to the reader's zone). Applying it would reverse merged behaviour.
  - P6P-04, P6C-09, and P6S-04: the coordinator asked to keep them as accepted exceptions unless a test-first fix is
    cheap. Only P6S-04 is owner-accepted (`owner-decision.md`). P6P-04 and P6C-09 are owner "fix" rows, and a unit may
    not accept or waive a row (D26, the owner decision). They stay open with their numbers unless fixed.
  - D39 is cited by the Shell closing run and by the coordinator but is not recorded in `tech-docs/005`. It is recorded
    there in this unit, as the closing run defines it.
- Harness: one run at a time under `local-tmp/p6-harness.lock` (created with noclobber, removed after each run), ports
  3101 and 3191, `apps/ayokoding-web/dist` rebuilt with `--skip-nx-cache` before the audit (`c0-build-dist.raw.txt`).
  The audit's unmasked run is `audit-unmasked-run.raw.txt`.
