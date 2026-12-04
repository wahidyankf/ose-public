# P6-Fix-Calc: C3 RED procedure for the four calculator scenarios

The RED runs use commit `6a1de351d` ("test(calculator): add RED checks for figures, sort, inputs, and regions"), the
commit that binds the sort, minimum-role inputs, region clear, and region advisory scenarios before their GREEN commit
`835e8f62b` and its follow-ups. The tree is exported with `git archive` into a scratch folder outside the worktree, so no
second worktree is created. The scratch folder is `<scratch>/red-6a1de351d`, and its `node_modules` is a link to the
worktree's `node_modules` (read only).

## Steps, as run

1. `git archive 6a1de351d | tar -x` into the scratch folder, then the asset steps of `build:assets` in the snapshot.
   At that commit `assets/js/mobile-nav-width.ts` does not exist yet, so the snapshot bundles only `progress`, `copy`,
   and `last-updated`, and the binary builds with `go build -trimpath -o dist/ayokoding-web ./cmd/ayokoding-web`
   (`red-build.raw.txt`, exit 0).
2. Unit godog: `go test ./tests/bdd/ -count=1 -v` in the snapshot (`c3-red-unit-godog-full.raw.txt`, exit 1). The package
   runs the full contract; 5 scenarios fail, 1 step is undefined (an unrelated path-progress step).
3. Integration: `go test ./tests/bdd-integration/ -count=1 -v` (`c3-red-integration-full.raw.txt`, exit 1), 140 scenarios,
   5 failed: the same five.
4. Real-corpus E2E: `npx bddgen` and `npx playwright test --config=playwright.real-corpus.config.ts` in the snapshot's fe
   home, filtered to the five titles (`c3-red-e2e-full.raw.txt`, exit 1), 15 failed (5 scenarios on chromium, firefox,
   and webkit) and 3 passed (the AI benchmark reference-results scenario, which the filter also matched).

## Deviation

`bddgen` stops on undefined steps in `specs/apps/ayokoding/web/behaviours/learning-progress/browser-progress.feature`, the
path-progress scenario that commit `57ff95080` binds after `6a1de351d`. For the E2E RED only, that one feature file is
moved out of the scratch snapshot (not out of the worktree). The calculator features are untouched, and the Unit and
Integration runs above ran before the move. The scratch copy is removed after the C3 logs are written.

## Result

Each RED is a real failure of the named scenario, with the message the scenario asserts:

| Scenario                                                                          | Unit                                                     | Integration | E2E                 |
| --------------------------------------------------------------------------------- | -------------------------------------------------------- | ----------- | ------------------- |
| The savings table can be sorted in either direction                               | `no element carries data-sort-toggle`                    | same        | fails in 3 browsers |
| The minimum-role tab shows the inputs of the chosen baseline                      | `baseline savings_target shows another baseline's input` | same        | fails in 3 browsers |
| A reader can clear the region filter                                              | `no element carries data-clear-region`                   | same        | fails in 3 browsers |
| A country that moves the region says so                                           | `body misses "data-region-advisory"`                     | same        | fails in 3 browsers |
| Calculator costs, savings, and minimum qualifying role (edited reference results) | `body misses "60,000 USD"`                               | same        | fails in 3 browsers |

Excerpts per group: `c3-red-sort-{unit,integration,e2e}.raw.txt`, `c3-red-inputs-*.raw.txt`, `c3-red-region-*.raw.txt`, and
`c3-red-figures-*.raw.txt`. The full logs are kept beside them. The earlier browser RED for the region control is
`c3-red-region-browser.raw.txt`.

GREEN for each group is in the existing `c3-green-*` logs, and the C4 gates on the final head are in `c4-*.raw.txt`.
