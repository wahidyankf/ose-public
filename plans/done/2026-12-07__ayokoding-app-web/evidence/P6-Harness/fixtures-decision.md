# Decision: pixel-diff images are generated at test time, not checked in

## Deviation from the plan

The plan named checked-in PNG fixtures in `apps/ayokoding-web/tests/fixtures/parity-tools/`: a block pair and a noise pair.
This change does not create them. No PNG or other binary file is committed for this unit, and no generator writes into
that folder.

## What replaces them

- Integration (`apps/ayokoding-web/tests/bdd-integration/reg_pixel_diff_test.go`): the Go test encodes each image pair with
  `image` and `image/png` into the scenario's `t.TempDir()`, then runs `parity.Run` on the operating-system host.
- E2E (`apps/ayokoding-web-fe-e2e/tests/e2e/steps/parity-tools.steps.ts`): Playwright screenshots two inline HTML pages per
  pair into the test's output directory, then spawns `go -C apps/ayokoding-web run ./cmd/parity pixel-diff`. The shared-rows
  check decodes both PNGs on a browser canvas, so no npm dependency is added.
- Unit (`apps/ayokoding-web/tests/bdd/reg_parity_tools_test.go` and `internal/parity/pixeldiff*_test.go`): the in-memory
  pairs, unchanged in content.

## Why

A binary generator step was not authorized, and generated images avoid committing binaries. A scratch generator that wrote
into the fixtures folder was denied by the auto-mode classifier earlier in this unit, and it was not retried.

## Checks

The same checks run on the same content: the 12 by 9 block at (8, 6) on a 40 by 30 white page; a pair differing by 3 per
channel at tolerance 8; and, for the taller-image rule, a 40 by 30 page against a 40 by 36 page whose extra 6 rows are black.
The expected regions and ratios are identical to the planned fixtures.

## Effect on delivery.md

Items that named the checked-in fixtures now read "generated at test time (see fixtures-decision.md)". The folder
`apps/ayokoding-web/tests/fixtures/parity-tools/` already exists with the tracked P3 inventory inputs (`sitemap.xml` and
`inventory.json`), which this change leaves unchanged. No PNG is added to it. The two PNG captures of the first noise
sample that the first noise run saved were removed from this evidence folder, so the repository holds no binary file for
this unit; the sample's numbers are in `noise-floor.md`.
