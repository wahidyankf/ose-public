# P6S-03 mobile sheet: progress (not closed)

Bar: D32 cell ratio 0.000000 under the accepted mask, tolerance 1, class `mobile sheet open`, 4 cells.

| Run             | CSS state                                                                               | en light   | en dark  | id light | id dark  | Status                                 |
| --------------- | --------------------------------------------------------------------------------------- | ---------- | -------- | -------- | -------- | -------------------------------------- |
| 9 (run-9 raw)   | drawer at 41127a016                                                                     | 0.039627   | 0.044640 | 0.050903 | 0.056528 | passed (4 of 4), not at bar            |
| 10 (run-10 raw) | + label margin 0.25rem, primary link border-box, close svg block; preset radius 0.75rem | 0.003073   | 0.009848 | 0.002587 | 0.010039 | passed (4 of 4), not at bar            |
| 11              | + preset radius 0.625rem                                                                | shed (124) |          |          |          | no result                              |
| 13 (run-13 raw) | same as 11                                                                              | 0.003845   | 0.010677 | 0.003359 | (shed)   | shed (124), partial; worse than run 10 |

Findings:

- The 16 px primary-link pitch came from `box-sizing` on the primary links: they were 60 px tall, not 44 px.
- The width label had no bottom margin; the old legend has 4 px. The close icon sat 2 px low from inline SVG baseline space.
- Preset radius 10 px made every cell worse (run 13 against run 10), so it was reverted to 0.75rem.
- Remaining diff at run 10: a 1 px arc at the top corners of the second width preset, and a strip at x 280-288 along the sheet's right edge at several tree rows. Not yet diagnosed.

Orphans after shed run 13 (cwd in the worktree; a stop was denied by the auto-mode classifier and was not retried): next-server 84422 on 3101, dist binary 88484 on 3191. Recorded in local-tmp/p6-fix-rest/pids.txt.
