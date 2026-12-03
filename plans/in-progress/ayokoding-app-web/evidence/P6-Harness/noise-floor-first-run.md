# First noise-floor run: a height difference between two captures of one old page

The first noise run of `test:e2e:design-parity` (mode `noise`) stopped after 81 tests. Its raw log was overwritten by the
rerun, so this note keeps the record.

- Result: 80 passed, 1 failed, 64 did not run.
- Failing test: `paths hub en 375px dark`.
- Failure: `parity: images differ in size: (375,2960) and (375,3056)`. The pixel tool compares same-size images only, so
  the spawn exited 1.
- Cause, as observed: two captures of the same old page had different full-page heights. The 64 that did not run were
  skipped because the `describe` block was in serial mode, and one failure skipped the rest of the block.

Two changes followed:

1. The serial mode was removed, so one failing sample no longer skips the others.
2. `capture` waits for the network to go idle after load, before it reads the page height. Late network content can
   change the height after load.
3. A page whose two captures differ in height is now a row, not a crash: the row names both heights and has no pixel
   ratio. The pixel tool is unchanged and still compares same-size images only.

The rerun (`noise-floor.md`) passed 145 of 145 tests. All 144 sample pairs had matching heights, so no pair was
recorded as not measured. The floor is 1. One pair (tools index, `id`, 768 px, dark) differs by one channel step on
0.0018% of its pixels. The other 143 pairs are identical.

The first failure was not reproduced in the rerun. One run is one observation, so the stability claim is limited to
these 144 pairs.
