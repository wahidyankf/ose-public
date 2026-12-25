# Decision record: where the pixel comparison lives

## Decision

The pixel diff is Go in `apps/ayokoding-web`, on the standard `image/png` package, and it runs as the subcommand
`parity pixel-diff A.png B.png [--tolerance 0-255]`. The fe home (`ayokoding-web-fe-e2e`) keeps only the capture and the
structural checks. It compares two captures by spawning `go -C apps/ayokoding-web run ./cmd/parity pixel-diff` with the
repository root as its working directory.

## Why

- The [BDD standard's Dedicated E2E row](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/behaviour-driven-development.md) lets
  a dedicated E2E project implement its owner's corpus only, with no independent Unit or Integration adapter and no
  independent spec. A pixel comparison with its own Unit tests in the fe home would be such an independent spec. In the
  owning app, the logic runs under `ayokoding-web:test:unit` with the 99% gate.
- Tech-doc 006 (design parity method) asks for no npm pixel library, so no dependency is added.
- The pixel logic and its Unit tests sit with the other parity tools, and the Gherkin scenario binds it at Unit,
  Integration, and E2E.

## Rejected alternatives

- **An npm pixel-diff package in the fe home.** A new dependency, and a pixel spec in the fe home that has no Unit adapter.
- **Pixel logic in the fe home's Playwright code.** The same independent-spec problem, and the logic would be untested
  outside the browser run.

## Cost and benefit of the new code (for the PR body)

- Cost (measured with `wc -l` and `git diff --stat`, after the taller-image change): the Go pixel logic is 141 lines
  (`internal/parity/pixeldiff.go`); `internal/parity/parity.go` has 55 insertions and 2 deletions; the Go pixel Unit tests
  are 215 lines (`pixeldiff_test.go`) and 150 lines (`pixeldiff_run_test.go`); the Unit godog binding file is 408 lines in
  all, and it also holds the inventory and gap steps. The Integration binding (`reg_pixel_diff_test.go`) is 244 lines. The fe
  harness is 273 lines of support, a 294-line spec, a 281-line steps file, and a 49-line config. No new dependency.
- Benefit: one tested pixel comparison that the old app's visual parity depends on, with the thresholds the plan requires.
  The harness runs it for all 144 sample captures in one baseline run, and it now compares pages of different heights over
  their shared rows, reporting the extra rows as one region, instead of skipping them.

## Behaviour of the command

- Both images are decoded as PNG and must have the same width and height. The comparison is strict. A height
  difference between two pages is reported by the harness as a finding, not compared by the tool.
- A pixel differs when any of its four channels differs by more than the tolerance, in 8-bit steps. Tolerance 0 to 255.
- Output is JSON: `ratio` (share of differing pixels) and `regions` (bounding box of each 4-connected differing area, in
  raster order of each area's first pixel).
- Usage errors exit 2. Unreadable or undecodable images, or a size mismatch, exit 1. `-h` exits 0.

## Reality check

Run from the repository root after GREEN, through HIPPO:

`rtk ./hippo run --class ephemeral --resource-tier light --disk-path . -- go -C apps/ayokoding-web run ./cmd/parity pixel-diff --help`

Result: exit code 0. The output is the flag list, `-tolerance int` with its description, in
`evidence/P6-Harness/pixel-diff-help.raw.txt`. The two image arguments are named in the top-level usage line, which
`parity` prints on a usage error, not in the flag list.
