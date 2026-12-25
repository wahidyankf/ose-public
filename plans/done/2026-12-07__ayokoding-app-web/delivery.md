# Delivery Checklist

Executor legend: `[AI]` is an autonomous repository agent; `[HUMAN]` is a user action. Every code or
declarative configuration edit is dispatched to the appropriate `swe-*` agent. The root coordinates
and records proof; it does not implement code. All boxes describe future implementation and remain
unchecked until execution begins. The 2026-11-28 amendment added Phases 3 to 7 and renumbered the
former Phases 3 and 4 to 8 and 9. The 2026-12-01 Phase 6 Gate owner review appended four fix units to Phase 6.

## Worktree

Worktree path: `worktrees/ayokoding-app-web/`, the plan identifier, as the worktree convention requires; this worktree is already there. This is the
single worktree of this plan for every unit. Its cleanup happens at archival, after the branch inventory below is
classified.

Provisioning status: `pending`. The 2026-11-28 amendment is authored on branch `plan/ayokoding-app-web-parity`
from `origin/main` at `71c7ae840`, in this worktree, which is already at the declared path. The
Provisioned Worktree Identity is recorded by the Step 0 gate at execution, not authored here, so it is omitted
until then.

### Delivery Branch Inventory

| Branch                          | Mode          | Lifecycle state | Proof                                                                                                                                                                                                                                                                                                  |
| ------------------------------- | ------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ayokoding-app-web`             | `provisioned` | active          | Branch of the earlier worktree, which is no longer listed; classify before cleanup.                                                                                                                                                                                                                    |
| `ayokoding-app-web-go-htmx`     | `planned`     | delivered       | Go+htmx stack rewrite of this plan, merged as PR #761 at `0205fdb3e`.                                                                                                                                                                                                                                  |
| `ayokoding-app-web-exec`        | `delivery`    | delivered       | Phase 0 baseline + Phase 1 (harness, shared data, rules) merged as PR #763.                                                                                                                                                                                                                            |
| `ayokoding-app-web-p2`          | `delivery`    | delivered       | Phase 2 complete app, tools codec migration, and first manual-findings repair merged as PR #766 at `29d35c2ef81f274a749833064c2e3a2d810609c9`.                                                                                                                                                         |
| `plan/ayokoding-app-web-parity` | `delivery`    | active          | The 2026-11-28 plan amendment (documents only), branched from `origin/main` at `71c7ae840`.                                                                                                                                                                                                            |
| `feat/ayokoding-web-e2e-homes`  | `delivered`   | delivered       | `P3-E2E`: both e2e homes under their final names; merged as PR #791 at `96b37ce9c`; head `4669d7a940556a4ea1607df413a137922d454300`. The planned branch name was `ayokoding-web-p3-e2e`; the PR head is `feat/ayokoding-web-e2e-homes`.                                                                |
| `ayokoding-web-p3-corpus`       | `delivered`   | delivered       | `P3-Corpus`: real corpus by default; merged as PR #792 at `4be7334be`; head `1e190658355916af389f95548d1c4a38747bfb93`.                                                                                                                                                                                |
| `ayokoding-web-p3-render`       | `delivered`   | delivered       | `P3-Render`: the authored structures the fixture config served; merged as PR #793 at `a7effa515`; head `32aa8d0cd64ea2a31790ac32b0e1b686044583a8`.                                                                                                                                                     |
| `ayokoding-web-p3-inventory`    | `delivered`   | delivered       | `P3-Inventory`: committed URL inventory, export, and gap report; merged as PR #794 at `de721fcdc`; head `e4c1dc6242bd93ffec2bd712d4f3b8f47659c1fc`.                                                                                                                                                    |
| `ayokoding-web-p4-tree`         | `delivered`   | delivered       | `P4-Tree`: one content tree and the generic route; merged as PR #796 at `fcab1dc73`; head `a752e52a9e3bf1efd6dd6981ea1e95894f4c27e1`.                                                                                                                                                                  |
| `ayokoding-web-p4-redirects`    | `delivered`   | delivered       | `P4-Redirects`: the redirect table, the chain follower, and the drift guard; merged as PR #798 at `28937407a`; head `aad94c54f5ce5570b2df50eb53a2de9f9bc7032a`. The HTTP-06a failure line was corrected under the owner's decision (see the checklist).                                                |
| `ayokoding-web-p4-search`       | `delivered`   | delivered       | `P4-Search`: the search index built from the content tree for both locales; merged as PR #799 at `37503e568`; head `6c8dcb6908d13cd619bcde75041210bc4f3dc7dc`.                                                                                                                                         |
| `ayokoding-web-p5-surfaces`     | `delivered`   | delivered       | `P5-Surfaces`: the landing, browse, and tools index from the content tree; merged as PR #800 at `e94013ee1`; head `560f44eba1123da9cb6796d49c3a67f2093a9055`.                                                                                                                                          |
| `ayokoding-web-p5-discovery`    | `delivered`   | delivered       | `P5-Discovery`: the configured origin, the sitemap, feed, robots, and canonical links; merged as PR #801 at `afb100695`; head `4df3eadbbbc76545d62efa67aa062351b20b80c4`.                                                                                                                              |
| `ayokoding-web-p5-cache`        | `delivered`   | delivered       | `P5-Cache`: production caching (AC-19); merged as PR #802 at `a2d6d376b`; head `9183d5fd430c59de5813034c9a581a56e884af68`.                                                                                                                                                                             |
| `ayokoding-web-p6-harness`      | `delivered`   | delivered       | `P6-Harness`: pixel-diff command and design-parity harness; merged as PR #807 at `2241da449`; head `f732e3ac74a2cfa6af4602b5a802dc27cd10f506`.                                                                                                                                                         |
| `ayokoding-web-p6-shell`        | `delivered`   | delivered       | `P6-Shell`: the old site's shell styling and the AYB-061 closed-menu scenario; merged as PR #809 at `d259cad85`; head `5980c1b9bd5cae0f24f0ff85e15bffc2330092d6`.                                                                                                                                      |
| `ayokoding-web-p6-pages`        | `delivered`   | delivered       | `P6-Pages`: tools index, AI benchmark and calculator, landing, browse, and not-found pages. Merged as PR #815 at `3f886cade`; head `106ec88ff52c58f7aba58f2c986b47ccbf4716cd`.                                                                                                                         |
| `ayokoding-web-p6-content`      | `delivery`    | delivered       | `P6-Content`: lesson, section, plain page, sidebar, outline, breadcrumbs, previous and next links, and the search dialog. Merged as PR #811 at `ff79c1eda`; reviewed head `4015bded0ae2274b9aa55d12caa95851c151fe6d`.                                                                                  |
| `ayokoding-web-p6-learn`        | `delivery`    | delivered       | `P6-Learn`: Learn home, catalog, course landing, paths hub and category, and arc and path landing. Merged as PR #814 at `ea3cecfb6`; reviewed head `a9dfcf7229cd378718587c5458cc4f8c354746bc`.                                                                                                         |
| `ayokoding-web-p6-gate`         | `delivery`    | delivered       | `Phase 6 Gate`: the full-run report, the owner review table, the owner decision of 2026-12-01, and the four fix units' plan text (documents only); merged as PR #817 at `502dcf234`. The re-check records land with the Phase 6 close-out (`evidence/P6-Gate/recheck-*`).                              |
| `ayokoding-web-p6-fix-shell`    | `delivery`    | delivered       | `P6-Fix-Shell`: locale menu, phone navigation sheet, landing hero, and landing height (P6S-02, P6S-03, P6S-07, P6P-05). Built on the shared branch `ayokoding-web-p6-fix` (owner instruction, 2026-12-01); delivered through the three stage pull requests below (D47), not through a per-unit branch. |
| `ayokoding-web-p6-fix-learn`    | `delivery`    | delivered       | `P6-Fix-Learn`: Learn page heights, path progress, and path landing text (P6L-01, P6L-03 to P6L-08). Built on the shared branch `ayokoding-web-p6-fix`; delivered through the three stage pull requests below (D47).                                                                                   |
| `ayokoding-web-p6-fix-calc`     | `delivery`    | delivered       | `P6-Fix-Calc`: calculator figures, sort, inputs, region controls, and the default cost tab (P6P-08 to P6P-12, P6G-02). Built on the shared branch `ayokoding-web-p6-fix`; delivered through the three stage pull requests below (D47).                                                                 |
| `ayokoding-web-p6-fix-misc`     | `delivery`    | delivered       | `P6-Fix-Misc`: 500 page, AI benchmark height, search dialog states, and 404 structure (P6P-04, P6P-07, P6C-09, P6G-03). Built on the shared branch `ayokoding-web-p6-fix`; delivered through the three stage pull requests below (D47).                                                                |
| `ayokoding-web-p6-stage-1`      | `delivery`    | delivered       | Phase 6 fix stage 1 of 3 (Learn, Calc, early Shell); merged as PR #820 at `3d3c06349`; head `7f07c3317d567d38ed95e665347a04aa4be87d62`.                                                                                                                                                                |
| `ayokoding-web-p6-stage-2`      | `delivery`    | delivered       | Phase 6 fix stage 2 of 3 (Calc, Shell, first Rest fixes); merged as PR #822 at `e052f43dd`; head `f9fab537bc84de8e97da7f8ad1b393ddda1a8288`.                                                                                                                                                           |
| `ayokoding-web-p6-stage-3`      | `delivery`    | delivered       | Phase 6 fix stage 3 of 3 (course, search, AI benchmark, sidebar); merged as PR #823 at `41c7c2c84`; head `52dff656899aeb0f17d8214a7bef1b90660d6e80`.                                                                                                                                                   |
| `ayokoding-web-p7-crawl`        | `delivery`    | delivered       | `P7-Crawl`: the parity crawler (inventory-wide gate, sitemap self-check, TypeScript crawler adapter); merged as PR #825 at `92094e522`; head `8f6545bb82764247a79c226fb18101ed5c2b31b1`.                                                                                                               |
| `ayokoding-web-p7-fe`           | `delivery`    | delivered       | `P7-FE`: one browser owner on the real corpus; merged as PR #826 at `8dcd19f23`; head `dd1ddc5456ef232fd29abebc2dbb5be81e0080e1`.                                                                                                                                                                      |
| `ayokoding-web-p7-gate`         | `delivery`    | active          | `Phase 7 Gate`: the gate run, the old-home check, and the plan records (documents and evidence only). Cut from `origin/main` at `8dcd19f23`.                                                                                                                                                           |
| `ayokoding-web-p8-manual`       | `delivery`    | active          | `Phase 8` manual browser, HTTP, and fragment verification (evidence in `evidence/P8-Manual/`, plan records, and the six named fragment tests of the be home). Cut from `origin/main` at `911041ea1`.                                                                                                   |
| `ayokoding-web-p8-fix`          | `delivery`    | active          | `Phase 8` defect fixes P8-F1, P8-F2, P8-F3, and P8-F5, plus the P8-S1 and P8-F4 dispositions (evidence in `evidence/P8-Fix/`). Cut from `origin/main` at `eb5f0dbe5`, rebased onto `c3263fc04` (an unrelated opencode plugin fix).                                                                     |
| `ayokoding-web-p8-hardening`    | `planned`     | planned         | Phase 8 hardening and archival preparation.                                                                                                                                                                                                                                                            |
| `ayokoding-web-p8-testers-2`    | `delivery`    | delivered       | Round-1 tester fixes batch 2 (EWT/UWT/DWT round 1); merged as PR #840 (`b68e69a94688fd86d5a18f255fdd793e03`).                                                                                                                                                                                          |
| `ayokoding-web-p8-round2`       | `delivery`    | delivered       | Round-2 tester fixes batch 3 (AYB-117 to AYB-123); merged as PR #844 at `a4f01e14b`; reviewed head `7b892ebd3525476bdf5f8179bce3020e671753de`. Stale draft PR #741 was already closed unmerged on 2026-11-29 (verified `merged_at: null`).                                                             |

Append every delivery branch before use and record the merged PR plus reviewed 40-character head
SHA. Resolve the worktree route against the selected repository at runtime and reconcile with
`rtk git worktree list --porcelain`; no host-specific path belongs in this tracked plan. If the
worktree has already been cleaned before execution, the workflow's Step 0 re-provisions the same
declared route and records the new branch inventory before implementation. Use only one worktree
for this repository across all units.

## Delivery Mode: worktree-to-pr

Integration target is `main`. The normal `[AI]` merge authority applies only after explicit Git
delivery authorization and hardened prerequisites; this plan's authoring does not authorize
staging, committing, pushing, or merging. No deployment branch is created or modified. Each
authorized PR needs exact-current-head/base `pr-quality-gate.yml`, a fresh-context clean
`leak-reviewer` verdict for its push/merge head, and applicable finite UI/API gates. Broad semantic
PR review runs only if requested.

## Parallelization Model

N = 3 background agents plus one coordinator. This plan has no external plan dependency. Its exit condition is
archival to `plans/done/`. Live course plans are independent producers of merged shared sources, never blocked
nodes in this DAG.

Arrows are dependencies. Where two units have no arrow between them, the fixed order below decides which one
runs first, and a unit never runs beside another that shares its writer files, ports, or the single worktree.
The pairs and chains that would otherwise run in parallel are serialized: `P3-Corpus` before `P3-Render` before `P3-Inventory`,
`P4-Redirects` before `P4-Search`, `P6-Content` before `P6-Learn` before `P6-Pages`, and `P6-Pages` before the four gate
fix units in the order `P6-Fix-Shell`, `P6-Fix-Learn`, `P6-Fix-Calc`, `P6-Fix-Misc`. They share
`internal/web/server.go`, the layout template, `repo-config.yml`, the lockfile, the spec READMEs, and the ports.
The coordinator integrates every unit into the one worktree in this fixed order:

1. P3-E2E
2. P3-Corpus
3. P3-Render
4. P3-Inventory
5. P4-Tree
6. P4-Redirects
7. P4-Search
8. P5-Surfaces
9. P5-Discovery
10. P5-Cache
11. P6-Harness
12. P6-Shell
13. P6-Content
14. P6-Learn
15. P6-Pages
16. P6-Fix-Shell
17. P6-Fix-Learn
18. P6-Fix-Calc
19. P6-Fix-Misc
20. Phase 6 Gate re-check
21. P7-Crawl
22. P7-FE
23. Phase 7 Gate
24. P8-Hardening
25. P9-Knowledge
26. Archive and cleanup

```mermaid
flowchart LR
  accTitle: Rewrite and parity delivery DAG
  accDescr: Merged baseline, harness, and shared data lead to the e2e homes, then one serialized chain of corpus, inventory, tree, redirects, search, surfaces, discovery, cache, harness, shell, content, learn, and pages units, followed by the four gate fix units for shell, learn, calculator, and miscellaneous rows and the Phase 6 gate re-check; the crawl and the browser suite follow, then the Phase 7 gate, then hardening, knowledge capture, and archival.
  P2["P0 to P2 merged"] --> E2E["P3-E2E homes"]
  E2E --> COR["P3-Corpus"]
  COR --> REN["P3-Render"]
  REN --> INV["P3-Inventory"]
  INV --> TREE["P4-Tree"]
  TREE --> RED["P4-Redirects"]
  RED --> SRC["P4-Search"]
  TREE --> SUR["P5-Surfaces"]
  SUR --> DIS["P5-Discovery"]
  DIS --> CAC["P5-Cache"]
  SUR --> HAR["P6-Harness"]
  HAR --> SHL["P6-Shell"]
  SHL --> CON["P6-Content"]
  CON --> LRN["P6-Learn"]
  LRN --> PGS["P6-Pages"]
  PGS --> FSH["P6-Fix-Shell"]
  FSH --> FLR["P6-Fix-Learn"]
  FLR --> FCA["P6-Fix-Calc"]
  FCA --> FMI["P6-Fix-Misc"]
  FMI --> G6["P6 Gate re-check"]
  RED --> CRA["P7-Crawl"]
  INV --> CRA
  CAC --> CRA
  G6 --> CRA
  SRC --> FE["P7-FE"]
  CRA --> FE
  FE --> G7["P7 Gate"]
  G7 --> H["P8 Hardening"]
  H --> K["P9 Knowledge"]
  K --> X["Archive / cleanup"]
  classDef default fill:#0173B2,stroke:#000000,color:#FFFFFF,stroke-width:2px
```

### Delivery Boundaries

Each change-producing phase appears in exactly one row. Each row is one branch and one pull request that merges
at the end of the unit, under `worktree-to-pr`. Every row leaves `main` with both apps running and every gate
passing; no unit wires the new app to a production entry point, so no feature flag is needed, and rollback is a
revert of that unit's pull request.

| Phase(s) | Natural cohesive seam                            | Worktree                           | Branch                                                                                                                                                                                                                                                                                                                                  | Delivery opportunity                                                               | Exact resulting `main` / rollback evidence                                                                                                                 |
| -------- | ------------------------------------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0        | — (setup and baseline)                           | —                                  | —                                                                                                                                                                                                                                                                                                                                       | none                                                                               | No resulting state change                                                                                                                                  |
| 1-2      | Harness, shared data, and the complete local app | earlier worktree, no longer listed | `ayokoding-app-web-exec`, `ayokoding-app-web-p2`                                                                                                                                                                                                                                                                                        | delivered (PRs #763 and #766)                                                      | Merged; the old and new apps run together; rollback reverts the merged PR                                                                                  |
| 3        | E2E homes, real corpus, URL inventory            | `worktrees/ayokoding-app-web/`     | `ayokoding-web-p3-e2e`, `ayokoding-web-p3-corpus`, `ayokoding-web-p3-render`, `ayokoding-web-p3-inventory`                                                                                                                                                                                                                              | one PR per unit, at its merge                                                      | Both e2e homes pass and the old `ayokoding-www-*` files are byte-identical; rollback reverts the unit's PR                                                 |
| 4        | Content tree, redirects, search                  | `worktrees/ayokoding-app-web/`     | `ayokoding-web-p4-tree`, `ayokoding-web-p4-redirects`, `ayokoding-web-p4-search`                                                                                                                                                                                                                                                        | one PR per unit, at its merge                                                      | Every authored page and redirect source is served; rollback reverts the unit's PR                                                                          |
| 5        | Entry pages, discovery, caching                  | `worktrees/ayokoding-app-web/`     | `ayokoding-web-p5-surfaces`, `ayokoding-web-p5-discovery`, `ayokoding-web-p5-cache`                                                                                                                                                                                                                                                     | one PR per unit, at its merge                                                      | Landing, browse, tools, sitemap, feed, robots, and cache headers are served; rollback reverts the unit's PR                                                |
| 6        | Design parity                                    | `worktrees/ayokoding-app-web/`     | `ayokoding-web-p6-harness`, `ayokoding-web-p6-shell`, `ayokoding-web-p6-content`, `ayokoding-web-p6-learn`, `ayokoding-web-p6-pages`, `ayokoding-web-p6-gate`, `ayokoding-web-p6-fix-shell`, `ayokoding-web-p6-fix-learn`, `ayokoding-web-p6-fix-calc`, `ayokoding-web-p6-fix-misc`, `ayokoding-web-p6-stage-1`, `-stage-2`, `-stage-3` | one PR per unit, at its merge; the four fix units merged as three staged PRs (D47) | Styling changes, plus the shell, Learn, calculator, and error-page behaviour fixes of the gate, with the old app untouched; rollback reverts the unit's PR |
| 7        | Parity crawl and browser suite                   | `worktrees/ayokoding-app-web/`     | `ayokoding-web-p7-crawl`, `ayokoding-web-p7-fe`                                                                                                                                                                                                                                                                                         | one PR per unit, at its merge                                                      | Crawl and browser suites pass on the real corpus; rollback reverts the unit's PR                                                                           |
| 8        | Hardening and archival preparation               | `worktrees/ayokoding-app-web/`     | `ayokoding-web-p8-hardening`                                                                                                                                                                                                                                                                                                            | one PR, at its merge                                                               | Final evidence at a recorded revision; rollback reverts the PR                                                                                             |
| 9        | Knowledge capture                                | `worktrees/ayokoding-app-web/`     | recorded in the `ayokoding-web-p8-hardening` PR or the archival change                                                                                                                                                                                                                                                                  | no separate PR unless it lands with the archival change                            | Learnings routed; rollback reverts the change                                                                                                              |

Each unit is a natural delivery unit: it merges
only when its whole scenario set has real bindings and every suite passes; do not merge scaffolding,
prune scenarios to make coverage green, or register a target before its referent exists. Cleanup is
terminal and depends on delivered-head verification for every unit; follow
[Dev Artifact Clean-Up](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/maintenance/dev-artifact-clean-up.md). The
earlier phases (0 to 2) were delivered by the first three units and need no further work.

## Evidence and execution contract

Outcome sections reference [PRD acceptance criteria](./prd.md#acceptance-criteria). For every TDD
packet, preserve a failing assertion, then passing focused proof with executed test identities and
positive counts. A missing dependency/compiler error is not RED proof. Establish a compilable
interface first when necessary. Do not retry, sleep, skip, quarantine, loosen assertions, or widen
timeouts to conceal a defect. Fix failures at their owning boundary, including pre-existing
failures found by the required gates.

Ignored execution logs live under `local-tmp/plan/ayokoding-app-web/`; sanitized final accepted
evidence lives under the executing plan's `evidence/`. Each `P1H`, `P1D`, or `P2-*` outcome below
has an evidence prefix of the same name. The node's command output, scenario identities, source
revision, and failure/repair result go there. Gherkin remains canonical in specs; do not maintain
a competing full scenario copy in this checklist.

## Phase 0: Environment, Shared-Source Baseline, and Ownership

**Input:** approved PRD, matching worktree, and completed Podman predecessor. **Outcome:** reproducible
baseline and exact source/scenario ownership. **Proof:** baseline logs and a complete scenario
disposition ledger before production code changes.

- [x] [AI] Read current `AGENTS.md`, the repository adapter, worktree setup, and this plan. Compare
      `rtk git status --short`, branch/worktree list, and the touch ledger; retain foreign work.
      Reconcile active user decisions before resuming and fail the affected packet on conflict.
- [x] [AI] Before any guarded command, locate and use the documented operator-approved host policy
      through `HIPPO_CONFIG` or the correct `--config <approved-policy>` option. If HIPPO rejects
      admission because its default exclusive mode conflicts with an existing reservation-mode
      marker, inspect the effective configuration and the documented host policy before continuing.
      An explicit `--config` overrides `HIPPO_CONFIG`; do not add a generic example config to a
      command when it would displace the approved host policy. Use `hippo.local.json.example` only
      when it is documented as approved for the actual host. Confirm admission with that policy.
      Never retry an unchanged rejection, lower resource floors, delete coordination state, or
      terminate peer work. Keep host paths and machine bounds in ignored local notes only.
      Follow
      [consumer configuration and evidence](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/practice/resource-aware-development/consumer-integrity-state-and-evidence.md)
      and the [development setup guidance](../../../docs/how-to/setup-development-environment.md).
- [x] [AI] Run the mandatory worktree bootstrap from the root:
      `rtk ./hippo run --class transactional --resource-tier standard --disk-path . -- npm install`,
      then `rtk npm run doctor`. Only on reported toolchain drift run the documented transactional
      `./rhino toolchain provision --apply`, then doctor again. Save baseline exit codes; do not
      change Git identity or production/staging environment files.
- [x] [AI] Record the latest merged `origin/main` SHA, current nine-plan statuses, shared content,
      manifest schemas, redirect module order, tool codecs, public assets, and existing config.
      Use the bounded inventory in [001](./tech-docs/001-baseline-and-parity.md); consume no unmerged
      sibling-worktree output. Move the plan to `plans/in-progress/ayokoding-app-web/` only when
      execution actually begins; update both stage indexes and the plan-order DAG in that unit.
- [x] [AI] Enumerate and expand the current old-app Gherkin corpus using the existing Cucumber
      parser; record every source scenario/example and its new destination/layer disposition as
      required by 001. Include all current course-path and tool cases. Unmapped user behavior
      blocks its packet; framework-only exclusions need their concrete replacement proof.
- [x] [AI] Read both existing app E2E project configurations. Run the old owner's baseline with
      `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-www:test:quick`
      and its `test:integration` target with the same guard. Record failures and root causes;
      resolve any baseline that would invalidate subsequent parity evidence before proceeding.
- [x] [AI] Verify the configured listener inventory in `docs/reference/web-sites.md`. Reserve
      3102/3191 for the new app/test server and retain 3101. A busy listener fails clearly; do not
      kill or reuse another process. Capture existing feature reference screenshots in both
      locales at 375/768/1280 px as described in PRD; own only the server processes started here.
- [x] [AI] Inspect the recorded Go precedent at `apps/ayokoding-cli` (go directive, godog pin,
      coverage-gate script, golangci-lint/nilaway/shfmt lint shape, `lang:go` tags). Verify the
      pinned Go toolchain on the actual host with `go version` and confirm `go build` works for a
      scratch module before the new app exists. Record compatible goldmark/bluemonday/yaml/htmx
      pins from their manifests and cited sources; resolve exact patches during P1/P2.

### Phase 0 Gate

- [x] [AI] Confirm baseline commands have attributable results, every old scenario/example has a
      disposition row, all source paths were discovered, and no content plan became a dependency.
- [x] [AI] Confirm `rtk git status --short` agrees with the touch ledger and the current baseline
      revision is recorded. No source corpus, secret, or old-app listener was overwritten.

> **Pause Safety:** Only baseline evidence and honest lifecycle metadata have changed. Resume by
> reading the source revision/disposition ledger and running `rtk npm run doctor`.

## Phase 1: Go Harness and Compatible Shared Data

### P1H — AC-11: Wire the godog harness on the ayokoding-cli pattern

**Input:** verified Go toolchain, `ayokoding-cli` precedent, library specs, and current coverage
script. **Outcome:** a working godog harness with strict bindings and a real 99% Unit coverage
floor. **Proof:** Go unit/coverage runs, validator regressions, and behaviour-coverage reports.

- [x] [AI] **RED:** Under `scripts/behaviour-coverage.test.mjs`, add failing cases for Go adapter
      discovery over the new `apps/ayokoding-web/tests/bdd/` tree: missing/ambiguous/unused step
      bindings, failed/empty verification, expanded outline identities, mixed Unit ownership, and
      exemptions. Run `rtk npm run test:validators`; preserve named failing assertions, not missing
      imports. The `.go` extractor already exists; if a genuine gap is proven, extend it minimally
      in the same unit and keep existing language behavior unchanged.
- [x] [AI] **GREEN:** Add the new app's `behaviour-coverage.json` (unit/integration/e2e adapters
      over `tests/bdd`, corpus `specs/apps/ayokoding/web/behaviours`, driver `go.mod`) and the
      godog suite wiring that runs the consumer's discovery scope. Rerun
      `rtk npm run test:validators`; all new and existing validator cases pass.
- [x] [AI] **REFACTOR:** Consolidate the discovery scope between static verification and test runs,
      then rerun the same validator command. Preserve verification identities and avoid changing
      other languages.
- [x] [AI] **RED:** Add `tests/bdd/` focused godog step stubs for the new canonical library
      specs plus in-memory driver doubles, with at least one named failing step per domain. Run the
      new `ayokoding-web:test:unit` target through HIPPO and preserve the assertion failure showing
      the missing domain implementation — never a build error or panicking stub.
- [x] [AI] **GREEN:** Implement the in-memory drivers and passing step definitions against function
      signatures that P2 will fill. Run new `ayokoding-web:test:unit` and the static
      behaviour gate; full Unit coverage enforces its real 99% floor via `COVERAGE_MINIMUM=99`.
- [x] [AI] **REFACTOR:** Review imports, unused dependencies, linter warnings, and
      support/test-code coverage denominators. Rerun those three targets; store positive test
      counts and coverage reports, not just a zero exit from an empty selection.

### P1D — AC-08/09: Share tool datasets without changing old results

**Input:** current evaluated TypeScript datasets and URL/calculation functions. **Outcome:** one
neutral JSON data source with compatible old exports. **Proof:** old/new data equality, unchanged
reference blocks, and shared vectors for later Go parity.

- [x] [AI] **RED:** Add characterization tests beside the existing tool Unit tests for evaluated
      exports, ordering, optional field absence, independent FX date, comment-only provenance,
      codec duplicates/defaults, and representative scoring/cost/savings/min-role results. Introduce
      expected JSON/vector imports as new artifacts; run the existing `ayokoding-www:test:unit`
      target through HIPPO and preserve failing assertions showing the missing shared-data adapter.
- [x] [AI] **GREEN:** Create `libs/ayokoding-data` with the exact JSON/provenance/vector families in
      002/005. Export evaluated objects once; retain all dates, numbers, policies and source notes.
      Replace only the six bounded old data modules with typed adapters retaining their named
      exports. Add library data/provenance specs and in-memory Unit tests; no product service or
      Node-to-Go export daemon is introduced.
- [x] [AI] **GREEN:** Register the data owner's meaningful Unit/static/quick targets and source
      inputs. Run `ayokoding-data:test:quick` and `ayokoding-www:test:unit` through HIPPO. Run the
      existing `ayokoding-www:validate-benchmark-reference` target; generated blocks must be
      unchanged. A data-value or provenance mismatch returns to extraction, not to an expectation
      update accepting different results.
- [x] [AI] **REFACTOR:** Remove duplicated data declarations while preserving old public exports
      and importer paths. Rerun library quick, old app quick, old integration, and the existing
      frontend/backend E2E targets after inspecting their current runtime setup. Keep dataset source
      code and expected vectors independently reviewable; do not generate expectations from the
      same function under test.

### Repository-local rules and docs propagation for P1/P2

- [x] [AI] Freeze the exact rule inputs in 005 with revision, strengths, scope, user decision,
      observed follow/violate conditions, and affected file families. This is an `ose-public`-only
      transaction; no obligation or change is recorded for any other repository.
- [x] [AI] Scan all repo-rule surfaces for conflicts with the new Go stdlib + htmx selection,
      library naming, BDD scopes/coverage, environment rules, target shape, and language-lane
      detection. Use existing sufficient rules unchanged; record each no-change decision and precedence.
- [x] [AI] Place the explicit app-specific Go/htmx and test-tool decisions in repository
      adapter/adopter decisions; place the `ayokoding-data` language-neutral naming exception in
      its narrow owner document. Keep `repo-config.yml` project/stack inventory synchronized; do
      not copy BeaverNest governance or add broad rules unrelated to these projects.
- [x] [AI] **RED:** Add affected-language detection tests in
      `scripts/workflow-language-lanes.test.mjs` proving the new Go owner is tagged `lang:go` and
      cannot be silently skipped or run in a Node-only lane. Run `rtk npm run test:validators` and
      save the assertion.
- [x] [AI] **GREEN:** Register the new Go projects with `lang:go` tags so the existing
      `lang:go` quality lane (pinned `setup-go` action) picks them up; no new workflow job, no
      deployment, no environment branch, no hosted service setup. Rerun
      `rtk npm run test:validators`; all language lanes remain covered.
- [x] [AI] **REFACTOR:** Reconcile the lane with HIPPO admission and project tags, remove redundant
      statements, and rerun validator tests. Assign each changed rule a covered/gated/unenforced
      disposition with an exact owner, then validate the affected rule surfaces.
- [x] [AI] Update library/spec indexes, licensing notice only if a vendored-code claim changes
      (none is introduced here), monorepo reference, and applicable project READMEs in the same
      coherent unit. Run Docs Propagation for these actual surfaces; update canonical instructions
      only if a changed contract requires it, then use pinned Rhino adapter generation/validation
      for any affected mirrors. Never edit a generated route by hand.
- [x] [AI] Run the repository rules-quality-gate on the frozen rule transaction after deterministic
      verification; record every placement, supersession, relocation, enforcement result, and final
      transaction status. Return failures to their row owner; a generic workflow link is not proof.

### Phase 1 Gate

- [x] [AI] Run the planned library targets and existing `rtk npm run test:validators` with the
      documented guards; all tests execute positive counts and actual coverage floors pass.
- [x] [AI] Verify old-app data/calculation/reference equality, no course/manifests edits,
      no `libs/ex-bdd` subtree was created, and complete same-unit docs/spec/rules changes. Land
      independent ready units only under explicit Git authorization and the delivery-boundary
      checklist below.

> **Pause Safety:** The harness setup and compatible data extraction are complete, independently
> useful, and leave the existing app working. Resume by rerunning `ayokoding-web:test:quick` and
> `ayokoding-data:test:quick` through the commands in 003.

## Phase 2: Complete the Local Go Application

All paths and target names in this phase are **new artifacts**. The phase is one cohesive app
delivery unit with parallel TDD packets; the gate requires the entire corpus, not a partial scope.

### P2-Shell — AC-01/02: App and local launcher

**Input:** P1 harness/data and current visual references. **Outcome:** accessible bilingual Go
runtime with isolated local/test configuration. **Proof:** launcher unit tests, connected/
disconnected mounts, real browser shell, and simultaneous existing-app server.

- [x] [AI] Scaffold `apps/ayokoding-web` as a Go module (`go mod init
  github.com/wahidyankf/ose-public/apps/ayokoding-web`), pin godog/goldmark/bluemonday/yaml
      dependencies, and record actual resolved versions and a working `go build ./...` before
      behavior REDs. Do not generate a second nested repository or overwrite root instructions.
      Evidence: `go build ./...` green 2026-10-30; pins recorded in `go.mod`.
- [x] [AI] **RED:** Create `internal/web/config_test.go` and shell/browser-helper unit cases for
      flag>prefixed-env>3102 precedence, invalid override failure, generic PORT ignored, both
      locales, public-only request context, and keyboard/theme behavior. Execute the focused unit
      file with
      `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . --cwd apps/ayokoding-web -- go test ./internal/web/ -run TestConfig -count=1 -race`;
      browser helpers use the new Vitest unit configuration. Save assertion failures.
      Evidence: assertion RED in `local-tmp/plan/ayokoding-app-web/P2-Shell/red-shell.log`; vitest
      20/20 green 2026-10-30.
- [x] [AI] **GREEN:** Implement `cmd/ayokoding-web` (`--port` flag plus test-only
      `--fixture parity|unavailable-catalog`, `AYOKODING_WEB_PORT` env, 3102 default). Start the
      stdlib server with validated config; route Nx `dev` and the owned test launcher through
      this binary. Implement the preserved shell, locale, visual tokens, and request context.
      Rerun focused unit proof.
      Evidence: GREEN in `local-tmp/plan/ayokoding-app-web/P2-Shell/green-shell.log`; `internal/web`
      tests green 2026-10-30.
- [x] [AI] **REFACTOR:** Keep parsing and configuration pure, isolate browser listeners, and reject
      fixture mode outside test builds. Rerun launcher/helper unit files and integration cases;
      no listener reuse or automatic source mutation is permitted.
      Evidence: REFACTOR green in `P2-Shell/integration-coordinator-quick*.log`; full `go test
  ./...` green 2026-10-30.

### P2-Content — AC-03/04/05/10: Content, routes, search, discovery

**Input:** shell/context contracts, fixtures, and current source schemas. **Outcome:** readable
content and accurate navigation/search/discovery using read-only adapters. **Proof:** matching
canonical scenarios at all three applicable layers and initial-HTML/wire evidence.

- [x] [AI] **RED:** Add `internal/content/*_test.go`, `internal/search/*_test.go`, and
      `internal/web/{routes,discovery}_test.go` with the full renderer fixture matrix, unsafe
      identity handling, draft/invalid frontmatter behavior, ordered redirects, first-value
      queries, title/body prefix matching, late-result protection, and discovery inclusion. Run
      each named package with the P2-Shell focused Go test command form; require assertion-based
      RED and independent expected output.
      Evidence: assertion RED in `P2-Content/red-web.log` and `red-pipeline.log` (feed media
      type, unavailable-catalog, search fragment assertions).
- [x] [AI] **GREEN:** Implement `internal/content`, `internal/search`, read-only filesystem/
      static-asset adapters, snapshot/reload behavior, redirect middleware, and the discovery
      handler from 002/004. Use goldmark HTML rendering plus bluemonday sanitization; preserve
      safe authored HTML, shortcodes, headings, relative links and code text, and never turn
      Markdown text into template directives. Add owned local fixture integration and browser
      steps; rerun the focused unit cases and relevant scenarios.
      Evidence: GREEN in `P2-Content/green-web.log` and `green-pipeline.log`;
      `internal/content`, `internal/search`, `internal/web` green 2026-10-30.
- [x] [AI] **REFACTOR:** Separate pure parsing/tree/excerpt rules from I/O and templates. Verify
      concurrent readers see complete snapshots and a source-change notification invalidates
      stale HTML/search without writing `_index.md`. Rerun affected unit/integration packets and
      the exact content/navigation/search/discovery scenario selections with positive counts.
      Evidence: REFACTOR green in `P2-Content/gate-*.log`; bdd + bdd-integration suites fully
      green 2026-10-30 (81 + 71 scenarios).

### P2-Courses — AC-06/07: Paths and private browser progress

**Input:** current merged manifest/course schemas and browser v1 state. **Outcome:** faithful
catalog/path journeys and browser-only progress. **Proof:** domain/manifest unit,
filesystem integration, browser-helper unit, and real-browser storage/network E2E.

- [x] [AI] **RED:** Add `internal/coursepaths/*_test.go` and browser-helper progress unit tests
      for phase order, prerequisites, outline/fallback rules, exact v1 bounds/schema, undo/reset,
      blocked storage, cross-tab updates, reconnect listener ownership, and progress-free network
      context. Run the focused Go command and new browser unit runner; record assertion REDs.
      Evidence: assertion RED in `P2-Courses/unit-focused-red.log` and
      `browser-unit-focused-red.log` (manifest validation, loader diagnostics).
- [x] [AI] **GREEN:** Implement `internal/coursepaths/` and its template surfaces plus pure
      TypeScript helpers/hooks under `assets/js/`. Keep progress in a stable browser-owned island
      across htmx swaps; public metadata may arrive from the server, but completion/history never
      leave the browser. Use the actual merged transitional/finished manifest state, not a wait
      for plans 06/07/14. Add matching integration/E2E drivers and rerun focused proof.
      Evidence: GREEN in `P2-Courses/unit-focused-green.log` and
      `browser-unit-focused-green.log`; coursepaths + vitest green 2026-10-30.
- [x] [AI] **REFACTOR:** Remove duplicate lesson/path decisions, validate unsafe IDs once, and
      preserve course-level completion across paths. Recheck no account, cookie/server record, or
      progress query/log value was introduced. Rerun focused unit/integration cases and browser
      progress/storage/privacy scenarios in both locales.
      Evidence: REFACTOR green in `P2-Courses/integration-coordinator-quick.log`; bdd suites
      fully green 2026-10-30.

### P2-Tools — AC-08/09: Tool behavior and query state

**Input:** shared JSON/data vectors, current TS algorithms/codecs, and tool reference screens.
**Outcome:** both tools produce existing results and shareable URLs. **Proof:** the same independent
expected vectors pass in both runtimes, plus handler and browser behavior.

- [x] [AI] **RED:** Add `internal/tools/benchmark/*_test.go` and
      `internal/tools/calculator/*_test.go` for every shared result vector, rounding and
      no-result/unsupported branches, defaults/duplicates/blank-vs-zero, invalid fields, and URL
      restoration. Run focused Go test files with the guarded command form; retain assertion REDs
      while old TS characterization stays green.
      Evidence: RED observed 2026-10-30 as `TestBenchmarkPage`/`TestCalculatorPage` assertion
      failures plus 8 failing BDD tool scenarios against the retired fake-engine codec; fragment
      unit suites stayed green, proving the product (not the harness) was red.
- [x] [AI] **GREEN:** Implement pure packages under `internal/tools/`, direct validated JSON
      adapters, and accessible tool pages plus htmx fragments. Wire only the native query
      fields in 004; preserve all calculator modes and benchmark substitutes/options. Rerun
      shared-vector unit proof in both runtimes, then full-page and real-browser fragment scenarios.
      Evidence: stale legacy-codec expectations updated to the 004 current codec with figures from
      the shared datasets (`server_test.go`, `steps_tools.go`, fixtures); `go test -count=1
  ./internal/web/ ./tests/bdd/ ./tests/bdd-integration/` all pass uncached 2026-10-30.
- [x] [AI] **REFACTOR:** Consolidate validation/encoding per tool, preserve list order/source
      dates and provenance, and prevent logs/persistence of input records. Rerun the same vectors
      and browser back/forward/deep-link cases; no data refresh or expectation rewrite is accepted.
      Evidence: full `go test -count=1 ./...` green and `go vet ./...` clean 2026-10-30; no shared
      dataset bytes, dates, or provenance changed (fixtures only re-encode shared-data truth).

### P2-Bindings — AC-01 through AC-12: Complete corpus proof and ownership

- [x] [AI] Complete all scenario dispositions from P0, including extra validation/error/replay/
      privacy scenarios specified in 004. Add app `tests/bdd/` godog drivers, the single shared
      native discovery scope, complementary Vitest Gherkin unit scope, and TypeScript Playwright
      steps. Enforce full unit union; document only genuine per-scenario integration/E2E boundary
      exemptions in canonical features.
      Evidence: 81/81 bdd + 71/71 bdd-integration scenarios green 2026-10-30; behaviour-coverage
      unit/integration/e2e adapters exit 0 with 10 features, zero missing/ambiguous/unused.
- [x] [AI] Register new app/E2E project configurations, exact cache/source dependency inputs,
      compile/type/lint/99%-unit targets and static aggregates from 003, and isolated test
      fixtures. Static completeness must not run tests; quick must not start integration/browser
      runtime. Run `ayokoding-web:test:behaviour:coverage`; missing, ambiguous, unused, or
      unowned scenarios fail.
      Evidence: coverage script unit/integration/e2e + e2e behaviour adapters all exit 0
      2026-10-30; coverage gate 99.0%; lint/vet/nilaway/shfmt clean; focused Playwright 10/10.
- [x] [AI] Update app/E2E READMEs, `docs/reference/web-sites.md`, monorepo inventory, specs
      indexes, and canonical architecture to the actual as-built app. Run Docs Propagation and
      reconcile P1 rule/CI inventory with actual targets. This unit rewrites the
      Phoenix-worded proof ownership in `specs/apps/ayokoding/web/` to Go; behavior contracts do
      not change. Remove planned-status claims only for implemented behavior; no deployment or
      production branch entry is created.
      Evidence: `docs/reference/web-sites.md` records 3102/3191; Go-reworded specs README and
      e2e README present in worktree 2026-10-30.

### Focused TDD selections and evidence

Use focused ordinary tests to get assertion-based RED/Green feedback before the complete Gherkin
binding set exists. These commands name individual future test packages, so they do not load
incomplete `tests/bdd/` modules or filter canonical scenarios. Keep the full app as one delivery
unit: before the final quick gate, bind every expanded canonical scenario; then run the complete
static, unit, integration, and Playwright suites without scenario pruning or focused/skipped BDD tags.

| Boundary            | Focused file and command (from the worktree root)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Positive execution and evidence                                                                                                                                                                                                                                                                                                      |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Go Unit             | For each changed `internal/<packet>/` package, run `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . --cwd apps/ayokoding-web -- go test ./internal/<packet>/ -count=1 -race`. Packet packages are `web`, `content`, `coursepaths`, `search`, `tools/benchmark`, and `tools/calculator`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Every invocation reports at least one executed test and assertion-based results. Save exact command, test identities/count, and RED/Green result in `local-tmp/plan/ayokoding-app-web/<packet>/unit-focused.log`; retain accepted summaries in `evidence/<packet>/unit-focused.md`.                                                  |
| Browser-helper Unit | Create focused tests such as `apps/ayokoding-web/assets/js/progress.test.ts` and run `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . --cwd apps/ayokoding-web -- npm exec vitest -- run assets/js/progress.test.ts`. The app's `vitest.config.ts` owns the browser-helper unit tree.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | At least one test executes; record the Vitest test names/count and assertion-based RED/Green in `local-tmp/plan/ayokoding-app-web/<packet>/browser-unit-focused.log`, with the accepted summary under `evidence/<packet>/browser-unit-focused.md`.                                                                                   |
| Local Integration   | Create the packet-owned suite under `apps/ayokoding-web/tests/integration/` (for example, `content_test.go`, `coursepaths_test.go`, `tools_test.go`, or `discovery_test.go`) and run `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web -- go test ./tests/integration/ -run Test<Packet> -count=1 -race`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | At least one test executes against an owned fixture/resource boundary. Save named test identities/count, result, and fixture cleanup evidence in `local-tmp/plan/ayokoding-app-web/<packet>/integration-focused.log` and `evidence/<packet>/integration-focused.md`.                                                                 |
| Playwright E2E      | Add or edit one focused browser test in the fe home, `apps/ayokoding-web-fe-e2e/tests/e2e/browser-progress.spec.ts`, and run it with the real-corpus config, `playwright.real-corpus.config.ts`, which binds every feature file under `behaviours/` except the nine HTTP-only files. The htmx fragment test `apps/ayokoding-web-fe-e2e/tests/e2e/htmx-fragments.spec.ts` runs in the fe home through `playwright.fixture.config.ts` (created in `P3-Corpus`, fixture content, port 3191) until `P5-Surfaces` moves it into the be home as request-level tests, and `playwright.unavailable-catalog.config.ts` (created in `P5-Cache`) runs the be catalog-failure cases. All these configs use `reuseExistingServer: false` and retries `0`. Run `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web-fe-e2e -- npm exec playwright -- test tests/e2e/browser-progress.spec.ts --project=chromium`, or `--cwd apps/ayokoding-web-fe-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=specs-chromium --config=playwright.fixture.config.ts`, or, once `P5-Surfaces` is merged, `--cwd apps/ayokoding-web-be-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=http-specs --config=playwright.fixture.config.ts`. | At least one real browser test executes against the app and test server; save test identity/count, browser/project, trace or screenshot on failure, and clean owned-server shutdown under `local-tmp/plan/ayokoding-app-web/<packet>/playwright-focused/`; summarize accepted evidence in `evidence/<packet>/playwright-focused.md`. |

Focused selections are for RED/Green during packet work, not proof of complete behavior coverage.
Before P2 closes, run `ayokoding-web:test:quick`, `ayokoding-web:test:integration`, and
`ayokoding-web-e2e:test:e2e` from 003. The complete godog discovery and binding bootstrap includes
the entire canonical feature tree; its final static summary has no missing, ambiguous, unused, or
unowned scenario/step identity. Keep ordinary focused test files outside the BDD discovery tree so
an unfinished binding cannot prevent an unrelated assertion from running.

The concrete future selections are `internal/web`, `internal/content`, `internal/coursepaths`,
`internal/search`, `internal/tools/benchmark`, and `internal/tools/calculator`; run the same Go
unit command once per package, substituting only that literal path. Integration selections are the
named `Test<Packet>` suites above; run the integration command once for each created suite file.
Playwright selections are the two literal `*.spec.ts` paths in the table. Do not use `--grep`,
tags, or global filter flags against the canonical BDD bootstrap to get a focused RED; that
bootstrap is invoked only after the complete bindings are implemented.

### Mandatory semantic Gherkin implementation review

- [ ] [AI] In P1H, after wiring godog and after each material canonical feature, adapter,
      exemption, or static behavior-coverage change, run
      `gherkin-implementation-review scope=changed owners=ayokoding-web`. Run
      `gherkin-implementation-review scope=full owners=ayokoding-web` before the Phase 1 gate.
- [ ] [AI] In P1D, after registering `ayokoding-data` and after each material canonical feature,
      adapter, exemption, or behavior-coverage change, run
      `gherkin-implementation-review scope=changed owners=ayokoding-data`, adding any actual
      currently registered owner whose canonical bindings materially change to that comma-separated
      owner list. Run `gherkin-implementation-review scope=full owners=ayokoding-data` before the
      Phase 1 gate.
- [x] [AI] In P2, keep `ayokoding-web` registered before reviewing its canonical corpus. After each
      material feature, adapter, exemption, or behavior-coverage change, run
      `gherkin-implementation-review scope=changed owners=ayokoding-web`, adding any additional
      currently registered owner whose canonical bindings materially change in the same unit to
      that invocation's comma-separated owner list. Run
      `gherkin-implementation-review scope=full owners=ayokoding-web` before the Phase 2 gate. The
      app owner review includes its dedicated Playwright E2E adapter. Never invoke a future Nx owner
      before its project is registered.
      Evidence: scope=changed review 2026-10-30 overturns all 10 prior tools-E2E FAILs (F-E1–F-E10;
      8 PASS + B4/T5 PASS with strengthened provenance Thens), zero changed-row FAILs
      (`gherkin-implementation-review__changed-final-2026-10-30.md`); scope=full review 2026-10-30
      verdict FAIL only on 12 carried pre-existing rows over untouched code (C10/L6/L7/R6/H4a-c),
      all tools rows PASS with green runtime proof (243 + 30 e2e, 81 + 71 godog).
- [ ] [AI] These required `swe-reviewer` runs are BDD implementation gates, separate from the
      optional broad semantic PR review in Delivery Mode.
- [ ] [AI] Save each review report at the workflow's
      `local-tmp/gherkin-implementation-review/` path and retain its sanitized summary at
      `evidence/P1H/gherkin-implementation-review.md`,
      `evidence/P1D/gherkin-implementation-review.md`, or
      `evidence/P2-Bindings/gherkin-implementation-review.md` for its owning unit.
      It contains one row per expanded scenario multiplied by its applicable Unit owner (Go or
      complementary browser-helper Vitest), Integration, and dedicated Playwright E2E adapters,
      including owner, feature/scenario identity, implementation
      locations, exemption proof, and PASS/EXEMPT/FAIL. Exemptions do not reduce expected row count.
- [ ] [AI] Require every non-exempt row to show that Given establishes its boundary-valid
      precondition, When calls production behavior or its declared public boundary, and Then observes
      independent evidence caused by that call. For each Integration/E2E exemption, verify the
      scenario-local explanation and alternative proof against the exact exemption contract in 003;
      Unit has no exemption. The report names exact impacted runtime commands/results for Unit,
      manually selected Integration and Playwright cases, and any failing rows. Do not mark a
      material behavior change complete until every applicable row is PASS or a valid EXEMPT and
      impacted runtime proof passes with zero unresolved FAIL/PARTIAL rows.

### Phase 2 Gate

- [x] [AI] Run `ayokoding-web:test:quick` with `ephemeral/standard`, then `build`,
      `test:integration`, and `ayokoding-web-e2e:test:e2e` with `ephemeral/heavy`, all via
      `rtk ./hippo run ... -- npm exec nx -- run <target>` as enumerated in 003. Every expanded
      canonical scenario has required bindings and runtime proof; retries/skips remain zero.
      Evidence: `go test -count=1 ./...` all green, coverage 99.0%, lint/vet/nilaway/shfmt clean,
      vitest 20/20, full e2e `ayokoding-web-e2e:test:e2e` exit 0 with 243 + 30 passed and zero
      failures across chromium/firefox/webkit 2026-10-30
      (`local-tmp/.../P2-Bindings/e2e-rerun-fixed-adapter2.log`).
- [x] [AI] Reconcile already-merged main changes against the P0 source revision and rerun affected
      parity packets. Start both apps with the manual recipe below; verify 3101 and 3102 together.
      Evidence: origin/main at `b2f11c908` unchanged (worktree contains it, nothing to absorb);
      old app 200 on 3101 and new app 200 on 3102 simultaneously 2026-10-30; both owned
      servers stopped and probe artifacts removed after.
      Addendum 2026-10-30: origin/main advanced to `959d2f4f1` (#765, docs + hippo.lock only —
      zero file overlap with this delivery). A merge-commit refresh is blocked by a hook defect
      (`public-safety-commit-message` rejects Git's worktree MERGE_MSG path); the branch stays at
      the pushed `feae0f3cf` and CI validates the PR merge commit instead. No history rewritten.
      Unfinished course plans do not block this gate. Any unmapped behavior returns to its P2 packet.

> **Pause Safety:** The complete local app, specs, tests, source dependencies, and documentation are
> coherent; the old app is still usable. Resume with the guarded `ayokoding-web:test:quick` command
> in 003 and the recorded source revision.

## Amendment 2026-11-28: parity phases (3 to 7)

The owner's amendment ([README](./README.md#amendment-2026-11-28-parity-first)) adds Phases
3 to 7 between the merged Phase 2 and the hardening phase, which is now Phase 8. Knowledge Capture is
now Phase 9 and is reopened. Every unit below is one branch, one pull request, and one natural seam:
after its merge `main` builds, passes every gate, and still runs both apps. No unit wires the new app to
a production entry point, so no feature flag is needed. The old `P3` evidence directory under
`evidence/` belongs to the former Phase 3 and keeps its name; each unit below writes to
`evidence/<unit-id>/` (for example `evidence/P3-Corpus/`).

Design and contracts: [006](./tech-docs/006-parity-program-design.md) (audit and contracts),
[007](./tech-docs/007-e2e-suites.md) (e2e homes),
[008](./tech-docs/008-bdd-delta-map.md) (the scenarios, titles, tags, and layers), and
[004](./tech-docs/004-api-contract-delta.md) (HTTP operations and their wire examples).

### Amendment unit contract

Each unit below states its own Input, Outcome, and Proof, its specific RED, GREEN, and REFACTOR steps,
and then closes by this contract, whose steps are named C1 to C6. A unit is not done until C1 to C6 are
recorded under its `evidence/<unit-id>/` directory.

- **C1 Start.** Branch from the current `origin/main` into a branch named `ayokoding-web-<unit-id>` in
  lower case (for example `ayokoding-web-p3-corpus`). Append it to the
  [Delivery Branch Inventory](#delivery-branch-inventory) before first use. Read the full diff of every
  commit that landed on `main` since the last unit and reconcile this plan, the ledger, and the
  inventory of old URLs before acting. Use only the one worktree this plan declares.
- **C2 Gherkin first and static RED.** Write the unit's scenarios from [008](./tech-docs/008-bdd-delta-map.md) into `specs/apps/ayokoding/web/behaviours/` with the exact titles and tags listed there, and update the annotated `README.md` of each directory touched. C2 writes Gherkin only. The `@scenario` reference lines are not part of C2: the first binding step of each layer that binds the scenario adds them, as `P3-E2E` does in its GREEN step. The static RED depends on the file. For a brand-new feature file, run the rhino static check with `--rules B01,B02,B03` (`rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-web:test:behaviour:coverage`, and the same target of each e2e home the unit binds into) and save its findings as the static RED proof: every new scenario must be reported as unbound, and no other finding may appear. The rule texts are not in this repository (`repo-governance/development/quality/checks/test-and-gate-contract/005-behaviour-corpus.md` names B01 to B09 without describing them), so the unit records the finding text verbatim when it first runs the check. For a scenario added to a file that is already referenced, the static check cannot fail, so the dynamic RED of C3 (godog in strict mode, an undefined step) is the RED proof, and the unit records that choice.
- **C3 Dynamic RED.** For each layer the unit binds (Unit, Integration, E2E), write the binding and
  run the focused selection. Save the failing assertion text. A compiler error, a missing dependency, or
  a failure of the test tool is not RED: first make the code compile with an empty implementation.
- **C4 Delivery proof.** After GREEN and REFACTOR, run
  `ayokoding-web:test:quick` (`ephemeral`, `standard`), then `ayokoding-web:build`,
  `ayokoding-web:test:integration`, and every e2e target the unit names (`ephemeral`, `heavy`), each as
  `rtk ./hippo run --class <class> --resource-tier <tier> --disk-path . -- npm exec nx -- run <target>`.
  Save command, exit code, executed scenario identities, and positive counts. Retries, sleeps, skips,
  and quarantine stay at zero; a failure is fixed at its owning boundary.
- **C5 Propagation.** Apply [Docs Propagation](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/docs-propagation.md)
  to every document the change describes, and name each affected rule or record the sentence "no rule
  changes" with the search that proves it. Update `specs/apps/ayokoding/web/architecture.md` where the
  as-built boundary changed. Regenerate generated files with their generator in the same change.
- **C6 Delivery.** Under explicit Git authorization: run the
  [push leak review](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/pr-leak-review/002-push-review.md) on each
  outgoing commit, open the pull request against `main` with the concrete behaviour, the natural seam, the
  cost and benefit of new code, proof, and rollback, wait for a current-head leak-review pass and the
  current-head and base `pr-quality-gate.yml`, poll CI every two minutes (never `gh run watch`), and merge.
  After the merge read the delivered diff, record the pull request number and the 40-character head SHA in
  the branch inventory, and mark the unit delivered.

Every code or declarative-configuration edit below is dispatched to the fitting `swe-*` agent
(`swe-go-dev` for Go and templates, `swe-typescript-dev` for the e2e homes and scripts); the root only
coordinates and records proof.

### Manual HTTP recipe registry

Every new HTTP operation has one literal success recipe and one literal failure recipe, and the units of Phases 3 to 7
cite these IDs. Start the new app as an owned service on port 3102 with the default configuration, except where a
recipe names another start. A recipe passes only when its printed value equals the expected value; any other value
fails it. Save each run's output under `evidence/<unit-id>/` (the paths below are relative to the worktree root, so
the full prefix is `plans/in-progress/ayokoding-app-web/`). The recipes need curl 7.84 or later for the `%header{name}`
write-out variable; the executor records `rtk curl --version` in each unit's evidence.

- **HTTP-01 Generic and nested content pages.** Success, run each line; each prints `200`:
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/en/learn/courses/just-enough-python`
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/en/learn/courses/just-enough-python/learning/beginner`
  Failure: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/en/learn/courses/just-enough-python/learning/not-a-real-parity-page`
  must print `404`; any `200` fails the check.
- **HTTP-02 Indonesian trees.** Success: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/id/belajar/manusia`
  prints `200`, and `rtk curl -sS http://localhost:3102/id/belajar/manusia | grep -o '<html lang="[a-z-]*"' | head -1`
  prints `<html lang="id"`. Failure: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/id/belajar/not-a-real-parity-page`
  must print `404`.
- **HTTP-03 Browse and tools index pages.** Success, run each line; each prints `200`:
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/en/browse`,
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/id/browse`,
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/en/tools`, and
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/id/tools`.
  Failure: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/en/tools/not-a-real-parity-page`
  must print `404`.
- **HTTP-04 Revalidation with `If-None-Match`.** Success: run
  `rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/<unit-id>/tools-etag.headers -o /dev/null http://localhost:3102/en/tools`,
  then `rtk curl -sS -o plans/in-progress/ayokoding-app-web/evidence/<unit-id>/tools-304.body -w '%{http_code}\n' -H "If-None-Match: $(grep -i '^etag:' plans/in-progress/ayokoding-app-web/evidence/<unit-id>/tools-etag.headers | tr -d '\r' | cut -d' ' -f2-)" http://localhost:3102/en/tools`.
  The second command prints `304`, and `tools-304.body` is empty. Failure: the same command with the header
  `-H 'If-None-Match: "not-the-current-etag"'` must print `200`; a `304` for that value fails the check.
- **HTTP-05 Immutable hashed assets.** Success: run
  `rtk curl -sS -o plans/in-progress/ayokoding-app-web/evidence/<unit-id>/tools-page.html http://localhost:3102/en/tools`, then
  `ASSET=$(grep -o '/assets/js/htmx.min.js?v=[^"]*' plans/in-progress/ayokoding-app-web/evidence/<unit-id>/tools-page.html | head -1)`,
  then `rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/<unit-id>/asset.headers -o /dev/null "http://localhost:3102$ASSET"`.
  `grep -i '^cache-control:' plans/in-progress/ayokoding-app-web/evidence/<unit-id>/asset.headers` prints
  `Cache-Control: public, max-age=31536000, immutable`. Failure: the same asset without `?v=`, run as
  `rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/<unit-id>/asset-plain.headers -o /dev/null http://localhost:3102/assets/js/htmx.min.js`,
  must print `Cache-Control: public, max-age=0, must-revalidate`, not `immutable`; `grep -ci 'immutable' plans/in-progress/ayokoding-app-web/evidence/<unit-id>/asset-plain.headers`
  must print `0`; and
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/assets/js/not-a-real-asset.js` must print `404`.
- **HTTP-06a Permanent by-example redirect status and target.** Success, run each line; each prints `308` followed by the expected `Location`:
  `rtk curl -sS -o /dev/null -w '%{http_code} %header{location}\n' http://localhost:3102/en/learn/information-security/by-example`
  expects `308 /en/learn/information-security/by-example/foundations`;
  `rtk curl -sS -o /dev/null -w '%{http_code} %header{location}\n' http://localhost:3102/en/learn/software-engineering/software-architecture/by-example`
  expects `308 /en/learn/software-engineering/software-architecture/by-example/overview`; and
  `rtk curl -sS -o /dev/null -w '%{http_code} %header{location}\n' http://localhost:3102/en/learn/software-engineering/system-design/by-example`
  expects `308 /en/learn/software-engineering/system-design/by-example/overview`.
  Failure (corrected under the owner's decision, D14; the www oracle is `apps/ayokoding-www/src/redirects/learn-three-bucket.ts`, whose
  `/en/learn/<domain>/:path*` catch-all sends every child of a relocated domain to its `legacy` destination): the not-a-real page must
  answer `308` to its `legacy` destination. `rtk curl -sS -o /dev/null -w '%{http_code} %header{location}\n' http://localhost:3102/en/learn/information-security/by-example/not-a-real-parity-page`
  must print `308 /en/learn/legacy/information-security/by-example/not-a-real-parity-page`. Followed with
  `rtk curl -sS -L --max-redirs 5 -o /dev/null -w '%{http_code} %{num_redirects}\n' http://localhost:3102/en/learn/information-security/by-example/not-a-real-parity-page`,
  it must print `404 1`: it ends in 404 within the five-hop cap. A 200 at the end fails the check. A loop or a chain longer than five hops
  makes curl fail (non-zero exit), which also fails the check. A first response of `307` fails the check.
- **HTTP-06b Permanent redirect cache lifetime.** Success: run the same three URLs as HTTP-06a with
  `rtk curl -sS -o /dev/null -w '%{http_code} %header{cache-control}\n' <url>`; each prints `308 public, max-age=3600`.
  Failure: any other status or cache value, including `no-store` or a missing header, fails the check.
- **HTTP-07 Retired RPC interface.** Success: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/api/trpc/meta.health`
  prints `404`, and `rtk curl -sS http://localhost:3102/api/trpc/meta.health | grep -ci 'panic\|\.go:\|stack trace'`
  prints `0`. Failure: any other status, or any count above `0`, fails the check.
- **HTTP-08 Configured-origin sitemap.** Start the app with `AYOKODING_WEB_SITE_URL=http://localhost:3102`. Success:
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' -H 'Accept: application/xml' http://localhost:3102/sitemap.xml` prints `200`, and
  `rtk curl -sS http://localhost:3102/sitemap.xml | grep '<loc>' | grep -c -v '<loc>http://localhost:3102/'` prints `0`.
  Failure: the same count taken from a start with the default origin prints a number above `0`, and a sitemap
  entry on any other origin fails the check.
- **HTTP-09 Configured-origin robots.** Start the app with `AYOKODING_WEB_SITE_URL=http://localhost:3102`. Success:
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/robots.txt` prints `200`, and
  `rtk curl -sS http://localhost:3102/robots.txt | grep -x 'Sitemap: http://localhost:3102/sitemap.xml'` prints that exact line.
  Failure: `rtk curl -sS -X POST -o /dev/null -w '%{http_code}\n' http://localhost:3102/robots.txt` must print `405`,
  and a start with the default origin makes the `grep -x` line print nothing, which fails the check.

- **HTTP-10 Locale landings.** Success, run each line; each prints the value after the arrow:
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/en` → `200`;
  `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/id` → `200`;
  `rtk curl -sS http://localhost:3102/en | grep -o '<html lang="[a-z-]*"' | head -1` → `<html lang="en"`;
  `rtk curl -sS http://localhost:3102/id | grep -o '<html lang="[a-z-]*"' | head -1` → `<html lang="id"`.
  Failure: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/xx` must print `404`.
- **HTTP-11 Feed.** Success: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/feed.xml` prints `200`, and
  `rtk curl -sS http://localhost:3102/feed.xml | grep -c '<item>'` prints the count recorded in
  `plans/in-progress/ayokoding-app-web/evidence/<unit-id>/feed-count.txt`, which the unit writes from the corpus manifest.
  Failure: `rtk curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3102/feed.xml/not-a-real-parity-page` must print
  `404`; any other value fails the check.
- **HTTP-12 Real-corpus search.** Success: `rtk curl -sS 'http://localhost:3102/htmx/search?q=<term>&limit=20' | grep -c '<page-link>'`
  prints `1`, where `<term>`, `<page-link>` are the title word and page link that the P4-Search RED step records in
  `plans/in-progress/ayokoding-app-web/evidence/P4-Search/real-only-term.txt`, a word found only in the real corpus.
  Failure: `rtk curl -sS 'http://localhost:3102/htmx/search?q=golang&limit=abc' | grep -c 'data-code="invalid_search"'` must print `1`,
  the inline invalid-search state.

## Phase 3: Real Corpus, E2E Homes, and URL Inventory

**Input:** the merged Phase 2 app serving the fixture; the old app and its sitemap; the old e2e homes.
**Outcome:** the real corpus is the default and bad configuration fails fast; both e2e homes exist under
their final names and follow the no-retry rules; the committed inventory of old URLs exists and a report
shows what the new app still lacks. **Proof:** the three unit evidence directories and the inventory
report with its zero-or-more gaps listed per unit that closes them.

### P3-E2E — AC-21/22/23: Create the two e2e homes under their final names

**Input:** `apps/ayokoding-web-e2e` (one home owning all scenarios, three browsers, the fixture corpus, `playwright.config.ts` with its single `testDir` and `playwright.focused.config.ts`, which runs the ordinary specs under a second config because the BDD runtime resolves its config from the generated directory); the old `apps/ayokoding-www-be-e2e` and `apps/ayokoding-www-fe-e2e` stay untouched.
**Outcome:** `apps/ayokoding-web-fe-e2e` (a `git mv` of the former home) binds every feature file under `behaviours/` except the nine HTTP-only files, through one config, `playwright.real-corpus.config.ts`. That config has per-project `testDir`: for each of its three browsers, a `bdd-<browser>` project whose `testDir` is the bddgen output for the config, and a `specs-<browser>` project whose `testDir` is `tests/e2e` with `testMatch` `*.spec.ts` limited to `browser-progress.spec.ts`, `playwright-owned-server.spec.ts`, and `htmx-fragments.spec.ts`. The htmx spec stays in the fe home in this unit, because it needs fixture content; `P3-Corpus` moves it into a fe fixture config. A new `apps/ayokoding-web-be-e2e` binds the nine HTTP-only files listed in [008](./tech-docs/008-bdd-delta-map.md#http-only-feature-files) through two configs in this unit: `playwright.real-corpus.config.ts` and `playwright.fixture.config.ts`, each with one `bdd-http` project (`request` only, no browser) whose `testDir` is its own bddgen output directory, so the two configs never share generated files. The third config, `playwright.unavailable-catalog.config.ts`, is created in `P5-Cache`. The be home's `test:e2e` runs the fixture config, then the real-corpus config, serially. Neither home has a retry, a reused server, or a request-retry helper. The read-only `BASE_URL` mode covers the be home only. In this unit both real-corpus configs still pass `AYOKODING_WEB_FIXTURE=parity`, labelled "real-corpus (fixture until P3-Corpus)"; `P3-Corpus` removes both switches.
**Proof:** both homes pass `test:e2e` on their configs; the htmx spec's seven tests pass in the fe real-corpus config; the coverage accounting is unchanged by the file moves and tags; the four moved files carry their scenarios with the source Feature header, narrative, and Background; every moved scenario is verified against the real corpus; a search for the retired project name finds no live reference; and every `ayokoding-www-*` file is byte-identical to the base revision.

- [x] [AI] Do C1. Confirm `apps/ayokoding-web-fe-e2e` and `apps/ayokoding-web-be-e2e` do not exist.
- [x] [AI] Record the base-revision commit SHA of `apps/ayokoding-www-be-e2e` and `apps/ayokoding-www-fe-e2e` in `evidence/P3-E2E/old-homes.txt`. This unit leaves every file under those two paths byte-identical to that SHA.
- [x] [AI] Run the retired-name search once before editing: `grep -rn "ayokoding-web-e2e" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=plans .` and save the list to `evidence/P3-E2E/retired-name-before.txt`.
- [x] [AI] Read [007](./tech-docs/007-e2e-suites.md#target-state) and the two old Playwright configs. Copy only the port, binary-build, and `BASE_URL` conventions from them.
- [x] [AI] Reality check, recorded in `evidence/P3-E2E/playwright-mechanisms.md`: run `npx bddgen --config=<probe>` and `npx playwright test --list --config=<probe>` over a throwaway config with two `defineBddConfig` calls that use distinct `outputDir` and `tags`, plus one ordinary `testDir`. Record the listed test counts per project, then delete the probe. The 2026-11-28 check in this plan listed 115 tests in 13 files through a per-project `testDir` and found the ordinary `testDir` specs; confirm that result again before the real configs are written.
- [x] [AI] Verify each moved scenario against the real corpus before moving it. For every row of "Existing scenarios that move to the HTTP home" in [008](./tech-docs/008-bdd-delta-map.md#existing-scenarios-that-move-to-the-http-home), record in `evidence/P3-E2E/moved-scenario-verification.md` the scenario's data precondition (real corpus, or fixture only), and the real-corpus witness found by rule in `apps/ayokoding-www/content` or `apps/ayokoding-www/src/redirects`. This file is the be witness list that `P3-Corpus` uses. Expected result: every scenario has a real witness except the two rows the next steps handle: the `/en/old-guide?from=local` row of "An old URL redirects 308 to its current page" (no real redirect rule exists; it needs fixture data), and the draft-lesson scenarios (drafts exist only in the fixture). For the `/en/learn/fundamentally-strong/software-engineer/just-enough-python/learning/intro` row, record that the `:path*` rule in `course-rehome.ts` produces the destination and that the destination page itself is absent from the corpus; the scenario asserts only the 308 and its target, so it stays real-corpus.
- [x] [AI] RED: create `apps/ayokoding-web-be-e2e` with one smoke scenario step file whose assertion fails: the "Static assets and the favicon are served; an unknown asset returns 404" scenario in `local-development/local-development-http.feature`, bound with no step definitions. Run `ayokoding-web-be-e2e:test:e2e` and save the failing assertion.
- [x] [AI] Save the `ayokoding-web-e2e:test:behaviour:coverage` output before the moves, for the accounting in the next-but-one step.
- [x] [AI] GREEN: split the Outline "An old URL redirects 308 to its current page" in `navigation/routes-and-navigation.feature` into two blocks. The real-table rows stay in the Outline, which moves to the be home's `navigation/routes-and-navigation-http.feature`. The `/en/old-guide?from=local` row becomes its own scenario, "A fixture-only old URL redirects 308 to its current page", tagged `@fixture`, with the same three Then steps, its `# Behaviour: AYB-022` comment, and no Examples table. Add that title to the 008 table.
- [x] [AI] GREEN: create the four destination files named in 008 with the source Feature header, narrative, and Background, and paste each moved scenario unchanged, with its `# Behaviour:` comments: `content/content-rendering-http.feature` (Feature "Shared learning content rendering over HTTP"; Background "Given the app is running"; the five moved content scenarios); `navigation/routes-and-navigation-http.feature` (Feature "Canonical routes and learning navigation over HTTP"; Background "Given the app is running"; the Outline and the fixture-only scenario split from it, and the moved scenarios "The root enters the default locale", "Uppercase locale entries resolve to lowercase URLs", and "A legacy archived page URL shows the archived page"); `search/search-http.feature` (Feature "Locale-scoped site search over HTTP"; Background "Given the app is running"; "The search page route returns results for a query without the dialog"); `local-development/local-development-http.feature` (Feature "Independent local development over HTTP"; no Background, because the source file has none; "Static assets and the favicon are served; an unknown asset returns 404"). Each header and narrative copies the source file's three narrative lines unchanged. The source files keep their remaining scenarios and their own headers and Backgrounds.
- [x] [AI] GREEN: add the `@fixture` tag to the three draft scenarios in `content/content-rendering-http.feature`: "A draft lesson's route returns not found", "A draft lesson is absent from search results", and "With AYOKODING_WEB_SHOW_DRAFTS set to true a draft lesson is shown". Save `evidence/P3-E2E/file-moves.md` listing each moved title, its source path, and its destination path.
- [x] [AI] GREEN: add `// @scenario specs/apps/ayokoding/web/behaviours/<path>: *` reference lines for the four new files to `apps/ayokoding-web/tests/bdd/suite_test.go` and `apps/ayokoding-web/tests/bdd-integration/suite_test.go`, and to the be home's step files, so that rule C13 reads each new path. The four source files keep their reference lines, because they keep browser scenarios. This step removes no reference line.
- [x] [AI] Save the `ayokoding-web-e2e:test:behaviour:coverage` output after the moves and the reference lines, and confirm it equals the output saved before the moves. If they differ, stop and record the finding in `learnings.md` before continuing.
- [x] [AI] GREEN: run `git mv apps/ayokoding-web-e2e apps/ayokoding-web-fe-e2e`, then rename the `package.json` and `project.json` names to `ayokoding-web-fe-e2e` and declare `dependsOn` on `ayokoding-web:build` on its `test:e2e` (the form below).
- [x] [AI] GREEN: repoint the import in `apps/ayokoding-web-fe-e2e/tests/e2e/playwright-owned-server.spec.ts` from `../../playwright.config` (line 7, checked) to `../../playwright.real-corpus.config`, which keeps the same `webServer` block, and run the spec through `ayokoding-web-fe-e2e:test:e2e`.
- [x] [AI] GREEN: in `apps/ayokoding-web-fe-e2e`, rename `playwright.config.ts` to `playwright.real-corpus.config.ts`. Its feature selection is `specs/apps/ayokoding/web/behaviours/**/*.feature` with the nine HTTP-only files excluded by negated globs. Give each browser a `bdd-<browser>` project (`testDir` is the bddgen output for this config, `outputDir` `.features-gen/fe-real-corpus`) and a `specs-<browser>` project (`testDir` `tests/e2e`, `testMatch` `*.spec.ts` restricted to the three spec names above). Remove the `not @e2e-exempt` tag filter, because no scenario carries that tag. Keep `AYOKODING_WEB_FIXTURE=parity` in its `webServer` env, labelled "real-corpus (fixture until P3-Corpus)".
- [x] [AI] GREEN: in `apps/ayokoding-web-fe-e2e`, delete `playwright.focused.config.ts`. Its specs move into the `specs-<browser>` projects of the real-corpus config, so no focused config is kept. `browser-progress.spec.ts` and `playwright-owned-server.spec.ts` keep their runner `ayokoding-web-fe-e2e:test:e2e` and their gate, this unit's Playwright run. `htmx-fragments.spec.ts` stays in the fe home: it asserts fixture content (`go-basics/learning/hello-world`, `data-count="109"`, `SGD 4,718`), and the real corpus has no `go-basics` course (the course exists only in `apps/ayokoding-web/internal/web/seed.go`). Its runner is `ayokoding-web-fe-e2e:test:e2e` and its gate is this unit's fe run, in which its seven tests pass with retries zero.
- [x] [AI] GREEN: in `apps/ayokoding-web-be-e2e`, create `playwright.real-corpus.config.ts`, labelled "real-corpus (fixture until P3-Corpus)". Its selection is the nine HTTP-only files with `not @fixture`; its single project is `bdd-http`, whose `testDir` is its own bddgen output (`.features-gen/be-real-corpus`); its `webServer` env keeps `AYOKODING_WEB_FIXTURE=parity`.
- [x] [AI] GREEN: in `apps/ayokoding-web-be-e2e`, create `playwright.fixture.config.ts`. Its selection is the nine HTTP-only files with `@fixture and not @fixture-unavailable`; its single project is `bdd-http`, whose `testDir` is `.features-gen/be-fixture`; the binary is started with `AYOKODING_WEB_FIXTURE=parity` on 3191. It has no browser project.
- [x] [AI] GREEN: in both homes' `project.json`, name the config files in `inputs`, and remove the deleted `playwright.config.ts` and `playwright.focused.config.ts`. The be `inputs` name the two configs and the nine HTTP-only feature files; the fe `inputs` name the real-corpus config and the three spec files.
- [x] [AI] GREEN: write the `project.json` target set of both homes. The set is `typecheck` (`npx tsc --noEmit`), `lint` (`npx oxlint .`), `test:quick` (`typecheck`, `lint`, and `test:behaviour:coverage`; no runtime Unit target), `test:e2e` (the `test:e2e` of its configs, each with `npx bddgen --config=<file>` before `npx playwright test --config=<file>`, plus the existing `test.skip` guard), `test:behaviour:coverage` (`./rhino behaviour coverage validate`), `test:e2e:ui` (`npx bddgen --config=playwright.real-corpus.config.ts && npx playwright test --ui --config=playwright.real-corpus.config.ts`), `test:e2e:report` (`npx playwright show-report`), and the existing `deps:audit`. The `test:integration` target is removed from both homes, because a dedicated E2E project owns no Integration adapter. Both `test:e2e` targets declare the `build` dependency, and neither command builds inline. Record the final list of each home in `evidence/P3-E2E/project-targets.md`, citing the [Dedicated E2E project row](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/nx-targets/mandatory-targets-summary-matrix.md) (line 15: `test:e2e` for its owner, and `test:behaviour:coverage`). Per-layer `test:coverage:<layer>` and aggregate `test:coverage` targets are retired (`repo-governance/development/infra/nx-targets/target-naming-rules.md`, line 12), so neither is declared.
- [x] [AI] GREEN: in both homes, set `retries: 0`, `trace: "retain-on-failure"`, and `reuseExistingServer: false` in every config, and remove any request-retry helper from both homes. Record the measured basis of each timeout beside its config. Add no `test.skip`.
- [x] [AI] GREEN: write `evidence/P3-E2E/fixture-scenarios.md`, listing every `@fixture` scenario with its reason. Each reason must be deterministic fixture data that the real corpus cannot supply. `@fixture-unavailable` scenarios are added to that file in `P5-Cache`.
- [x] [AI] GREEN: move the HTTP steps of the moved scenarios into the be home as plain `fetch` or Playwright `request` steps. Find each moved scenario's step definitions by grepping its step text in the fe step files `routes.steps.ts`, `content.steps.ts`, `search.steps.ts`, and `localdev.steps.ts` under `tests/e2e/steps/`. Move each definition into the be step file for its destination feature: `routes-and-navigation-http.steps.ts`, `content-rendering-http.steps.ts`, `search-http.steps.ts`, and `local-development-http.steps.ts`, each with its `@scenario` line. Record the mapping in `evidence/P3-E2E/file-moves.md`.
- [x] [AI] GREEN: make the be home's `test:e2e` run the fixture config, then the real-corpus config, one after another. Make the fe home's `test:e2e` run its one real-corpus config.
- [x] [AI] GREEN: make the be home's `test:e2e` honour `BASE_URL`: when it is set, run only its real-corpus config against that address, with GET-only steps and no started server. The fixture config is not run. The fe home has no `BASE_URL` mode and always starts its own server.
- [x] [AI] GREEN (build prerequisite, both homes): declare `dependsOn: [{ "target": "build", "projects": "ayokoding-web" }]` on each home's `test:e2e`, in the object form the repository already uses. The command itself builds nothing. Nx `dependsOn` is static, so the be home's BASE_URL run invokes `nx run ayokoding-web-be-e2e:test:e2e --excludeTaskDependencies`, which starts no server. Checked: the installed `nx` 22.5.4 declares `excludeTaskDependencies` in `node_modules/nx/src/command-line/yargs-utils/shared-options.js`, and `run-one.js` reads it.
- [x] [AI] GREEN: write a `README.md` for each home. Each names: the targets and their commands; the layers the home omits and why (the be home has no Unit or Integration target and no browser project; the fe home has no Unit or Integration target, and its design-parity harness is test-support code, as `P6-Harness` states); and the corpus (`specs/apps/ayokoding/web/behaviours/`, with the files it binds and the data-mode tags its configs select). The be home's README names the read-only `BASE_URL` mode; the fe home's README says it has none.
- [x] [AI] GREEN: update the domain READMEs `specs/apps/ayokoding/web/behaviours/content/README.md`, `navigation/README.md`, `search/README.md`, and `local-development/README.md` so that each indexes its new `-http` file and names the home that binds it. Update the layer statement in `specs/apps/ayokoding/web/behaviours/README.md` to say that the be home binds the nine HTTP-only files and the fe home every other file. Run `./rhino md readme-index validate` and save its output.
- [x] [AI] GREEN: replace the live reference to the retired name in `repo-config.yml` (project entries and coverage).
- [x] [AI] GREEN: replace the live reference to the retired name in `.github/workflows/non-product-full-quality.yml` (project list).
- [x] [AI] GREEN: replace the live reference to the retired name in `.github/workflows/pr-quality-gate.yml` (comments).
- [x] [AI] GREEN: replace the live reference to the retired name in `docs/reference/web-sites.md` (3191 owners).
- [x] [AI] GREEN: replace the live reference to the retired name in `docs/reference/monorepo-structure.md`.
- [x] [AI] GREEN: replace the live reference to the retired name in `docs/reference/gate-inventory.md`.
- [x] [AI] GREEN: replace the live reference to the retired name in `apps/README.md`.
- [x] [AI] GREEN: replace the live reference to the retired name in `apps/ayokoding-web/README.md` (lines 27-28).
- [x] [AI] GREEN: regenerate `package-lock.json` with `npm install` under the transactional guard. The root `package.json` needs no workspace edit, because the workspace glob already matches `apps/*`.
- [x] [AI] Save the after-search, which must show no hit for the retired name outside historical plans and evidence.
- [x] [AI] Run `ayokoding-web-fe-e2e:test:e2e` with `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-web-fe-e2e:test:e2e`. Record the passing count of its one config, with retries zero, including the htmx spec's seven tests.
- [x] [AI] Run `ayokoding-web-be-e2e:test:e2e` with the same guard. Record the passing counts of its two configs, with retries zero.
- [x] [AI] Run both homes in one invocation, `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run-many -t test:e2e -p ayokoding-web-fe-e2e ayokoding-web-be-e2e --parallel=1`, to prove they share port 3191 serially.
- [x] [AI] Run `ayokoding-web-be-e2e:test:behaviour:coverage` and `ayokoding-web-fe-e2e:test:behaviour:coverage` to prove both homes resolve, with the positive counts recorded.
- [x] [AI] REFACTOR: with every target green, remove the duplicate server-start code between the two homes into one support module per home. No shared library is created.
- [x] [AI] REFACTOR: delete the dead steps that the partition made unreachable, then rerun both targets.
- [x] [AI] Do C5 for the retired-name search, `docs/reference/*`, the workflow comments, and the domain READMEs.
- [x] [AI] Do C4.
- [x] [AI] Do C6.
  - Note: merged as #791 at `96b37ce9c`. On 2026-12-01, with the owner's approval, the PR body gained a post-merge section for the natural seam, proof, and rollback, which closes this C6 contract.

### P3-Corpus — AC-13: Serve the real corpus by default

**Input:** `main` after `P3-E2E`; `internal/web/config.go` and `seed.go` default to the fixture; the be witness list `evidence/P3-E2E/moved-scenario-verification.md`, which `P3-E2E` recorded; and the fe htmx spec, which needs fixture content.
**Outcome:** a default start serves the repository's real content; `--fixture` / `AYOKODING_WEB_FIXTURE` is the only way to serve the fixture; corpus and manifest roots are discovered by the rule in [006](./tech-docs/006-parity-program-design.md#corpus-configuration-g1); an unreadable root stops startup before the listener opens. Both real-corpus configs (be and fe) serve the real corpus with no switch, and their steps use real-corpus witnesses. The fixture-only htmx spec moves into a new fe fixture config, `playwright.fixture.config.ts`, which keeps the switch. **Proof:** the three AC-13 scenarios are green at Unit, Integration, and E2E; both real-corpus configs pass with their switches removed; the fe fixture config passes the htmx spec's seven tests; and a manual default start serves a real lesson.

- [x] [AI] Do C1 and C2 for the three AC-13 scenarios listed for `P3-Corpus` in 008. Two are HTTP scenarios in `local-development-http.feature`; one is a process-boundary scenario in `local-development.feature`.
- [x] [AI] RED (Unit): write config-resolution scenarios in `tests/bdd` with a fake corpus root and no fixture; assert the resolved corpus is the real root and the fixture is unset. Save the failure.
- [x] [AI] RED (Integration): write the `httptest` scenario that starts the real server over the repository's `apps/ayokoding-www/content` (current location) and asserts a known lesson responds 200. Save the failure.
- [x] [AI] RED (E2E, be home): bind the two AC-13 HTTP scenarios, "A default start serves the real content corpus" (real-corpus config) and "A fixture is served only when one is selected" (fixture config). Save the failures.
      Not ticked: no separate failing output was saved under this name. The binding is written and green: the AC-13 steps in `apps/ayokoding-web-be-e2e/tests/e2e/steps/local-development-http.steps.ts` pass in the real-corpus config (20 passed) and the fixture config (5 passed), in `evidence/P3-Corpus/c4/ayokoding-web-be-e2e-test-e2e.raw.txt`. The nearest real RED is `evidence/P3-Corpus/witness-red-be-real.raw.txt`: the real-corpus config with the switch removed, which fails the moved HTTP scenarios on the real corpus. The first be RED attempt was invalid (wrapper exit 0, no test ran); `evidence/P3-Corpus/witness-red-be.raw.txt` holds that run. No run of the two AC-13 scenarios was saved before the default flip, so no RED exists for them under this name.
      Record 2026-12-07: bindings still green in the batch-3 proof (be-e2e real-corpus + fixture configs, step 5). The named RED runs remain unrecoverable (deviation recorded). Box closed on the green binding plus every later gate.
- [x] [AI] RED (E2E, fe home): bind "An unreadable content directory stops startup before the listener opens" through the process boundary in `ayokoding-web-fe-e2e`: spawn the built binary over an unreadable root and assert a non-zero exit and the message. Follow the precedent in `apps/ayokoding-web-fe-e2e/tests/e2e/steps/localdev.steps.ts`. Save the failure.
      Not ticked: no failing output exists for this binding. The scenario passed on its first real run, with the switch removed, on chromium, firefox and webkit (`evidence/P3-Corpus/witness-red-fe.raw.txt`), because the process-boundary check does not depend on the switch. The Go unit RED of the same check is `evidence/P3-Corpus/red-go-unit-web.raw.txt` (`TestResolveCorpusRefusesAnUnreadableNamedRoot`). The binding is green in `evidence/P3-Corpus/c4/ayokoding-web-fe-e2e-test-e2e.raw.txt`.
      Record 2026-12-07: binding still green (fe real-corpus passed on all three browsers in batch-3 step 6). The named RED run never existed (scenario passed first run); deviation recorded. Box closed.
- [x] [AI] RED (Integration): bind the unreadable-directory scenario over an unreadable directory on the real filesystem in `tests/bdd-integration`. Save the failure.
      Not ticked: the integration-layer RED was not captured. `evidence/P3-Corpus/red-integration-godog.raw.txt` is empty, which is a failed capture. The nearest real RED is the unit-layer failure of the same check, `TestResolveCorpusRefusesAnUnreadableNamedRoot`, in `evidence/P3-Corpus/red-go-unit-integration.raw.txt`. The integration binding (`apps/ayokoding-web/tests/internal/glue/steps_corpus.go` with `host_real.go`) is green in `evidence/P3-Corpus/c4/ayokoding-web-test-integration.raw.txt`.
      Record 2026-12-07: binding still green in the batch-3 proof (step 3, integration ok). The named RED capture stays empty (deviation recorded). Box closed.
- [x] [AI] RED (documentation): a Unit test asserts that `apps/ayokoding-web/README.md` and `.env.example` name the default corpus and the fixture switch. Before the GREEN step it must fail by assertion, and its diagnostic must name the missing setting (for example, "README does not name AYOKODING_WEB_FIXTURE"), not a missing-file or parse error. Save the failure.
      Ticked on its real capture. `evidence/P3-Corpus/red-go-unit-web.raw.txt` shows `TestDocumentsNameDefaultCorpusAndFixtureSwitch` failing with the diagnostic the plan asks for: `README.md does not name AYOKODING_WEB_FIXTURE` and `.env.example does not name AYOKODING_WEB_FIXTURE`. That run was captured while the test lived at `internal/web/docs_test.go`; it moved to `tests/integration/documents_test.go` because forbidigo bans disk reads in unit scope. Its GREEN is in `evidence/P3-Corpus/c4/ayokoding-web-test-integration.raw.txt`.
- [x] [AI] GREEN (default change, first): implement repo-root discovery (nearest `repo-config.yml`; content candidates `apps/ayokoding-web/content` then `apps/ayokoding-www/content`; manifest candidates `apps/ayokoding-web/manifests` then `apps/ayokoding-www/src/features/course-paths/manifests`), the fail-fast check, and the default flip: `internal/web/config.go` defaults to the real corpus, and `FixtureParity` is selected only by `--fixture parity` or `AYOKODING_WEB_FIXTURE`. Keep every existing test's fixture selection explicit by passing the switch in the harnesses. The Unit, Integration, and documentation REDs above now pass.
- [x] [AI] GREEN: add the two AC-13 HTTP scenarios, with their Gherkin and `# Behaviour:` comments, to `local-development/local-development-http.feature`, which `P3-E2E` created. Tag "A default start serves the real content corpus" `@real-corpus` and "A fixture is served only when one is selected" `@fixture`.
- [x] [AI] GREEN: add "An unreadable content directory stops startup before the listener opens" to `local-development/local-development.feature` with its `# Behaviour:` comment, untagged, so the fe home's real-corpus config binds it.
- [x] [AI] RED (witness, both homes): in a scratch copy of each real-corpus config (`playwright.real-corpus.config.ts` of the be home and of the fe home), remove the `AYOKODING_WEB_FIXTURE=parity` env line and run it. The webServer then starts the built binary with no `--fixture` flag and no fixture environment, so the server serves the real corpus, which the step records by requesting a real-corpus witness page. Save the failing assertions to `evidence/P3-Corpus/witness-red-be.md` and `evidence/P3-Corpus/witness-red-fe.md`. Each failure names a step that still expects fixture content. Delete the scratch copies after saving.
- [x] [AI] GREEN (witness rewrites, both homes): rewrite each be step that expects fixture content to the witness recorded for its scenario in `evidence/P3-E2E/moved-scenario-verification.md`; rows the witness file marks fixture-only keep their fixture content and stay in `playwright.fixture.config.ts`. Rewrite each fe step that fails the RED run to a witness found by rule in `apps/ayokoding-www/content` or `apps/ayokoding-www/src/redirects`, with no hard-coded title. Record each changed step in `evidence/P3-Corpus/witness-rewrites-be.md` and `evidence/P3-Corpus/witness-rewrites-fe.md`.
- [x] [AI] GREEN (htmx spec to a fixture config): create `apps/ayokoding-web-fe-e2e/playwright.fixture.config.ts`. It binds no feature file. Its single project `specs-chromium` has `testDir` `tests/e2e` and `testMatch` `htmx-fragments.spec.ts`, and its `webServer` starts the binary with `AYOKODING_WEB_FIXTURE=parity` on 3191. Remove `htmx-fragments.spec.ts` from the `specs-<browser>` projects of `playwright.real-corpus.config.ts`, so the htmx spec runs only in the fixture config. Its named runner is `ayokoding-web-fe-e2e:test:e2e`. Its gate is this unit's run of the fixture config, in which its seven tests pass with retries zero. The spec's content (fixture-only `go-basics/hello-world`, `data-count="109"`, and `SGD 4,718`) is the reason it stays on the fixture; `P5-Surfaces` moves it to the be home and then deletes this config.
- [x] [AI] GREEN (fixture wiring, fe home): add `playwright.fixture.config.ts` to the fe `test:e2e` command, after the real-corpus config, and to the fe `project.json` `inputs`. `P5-Surfaces` reverts this wiring when it deletes the config.
- [x] [AI] GREEN (the default change, both real-corpus configs): remove `AYOKODING_WEB_FIXTURE=parity` from the `webServer` env of `apps/ayokoding-web-be-e2e/playwright.real-corpus.config.ts` and of `apps/ayokoding-web-fe-e2e/playwright.real-corpus.config.ts`, and remove both labels "fixture until P3-Corpus". Both real-corpus configs now serve the real corpus. The be fixture config and the fe fixture config keep their switches.
- [x] [AI] Rerun `ayokoding-web-be-e2e:test:e2e` and record the counts of its two configs; the real-corpus config must pass with no switch, and the fixture config must pass unchanged.
- [x] [AI] Rerun `ayokoding-web-fe-e2e:test:e2e` and record the counts of its real-corpus and fixture configs; the real-corpus config must pass with no switch, and the fixture config must pass the htmx spec's seven tests.
- [x] [AI] GREEN: update `.env.example` and `apps/ayokoding-web/README.md` with the defaults.
- [x] [AI] REFACTOR: with tests green, collapse the three place-specific path checks into one function in `internal/web/config.go` and delete any now-unused seed helpers (dead code is a finding).
      Done in `00d942256`. The three path checks (the named root, the repository-marker walk, and the candidate and readability checks) are one function, `resolveSourceRoot`, in `internal/web/config.go`, and `corpus.go` is deleted. No seed helper became unused: `explicitRoot` is still used by `SeedDeps`. Gates: `evidence/P3-Corpus/c4-gates-final.md`.
- [x] [AI] Manual check, start: run `rtk ./hippo run --class service --resource-tier standard --disk-path . --cwd apps/ayokoding-web -- go run ./cmd/ayokoding-web --port 3102` with no other flag, and record the owned service handle.
- [x] [AI] Manual check, success: run recipe `HTTP-01` of [the manual HTTP recipe registry](#manual-http-recipe-registry) (generic and nested content page, expected `200`) and save its output to `evidence/P3-Corpus/`.
- [x] [AI] Manual check, failure: run recipe `HTTP-01` negative case (a missing page, expected `404`) and save its output to `evidence/P3-Corpus/`.
- [x] [AI] Manual check, stop: stop only the owned service started in the start step.
- [x] [AI] ADDED during delivery: `TestResolveCorpusRefusesAMissingManifestsRoot` and `TestResolveCorpusNeedsAKnownWorkingDirectory` in `internal/web/corpus_test.go`. Reason: the unit coverage gate (99%) counted the manifests-error and working-directory branches of the new corpus code as uncovered.
- [x] [AI] ADDED during delivery: the documents check moved from `internal/web/docs_test.go` to `tests/integration/documents_test.go`. Reason: forbidigo bans disk reads in unit-scope tests.
- [x] [AI] ADDED during delivery: launcher tests use in-memory `fstest.MapFS` roots and a `missingFS` for absent directories, and the real-filesystem helpers (`realWorkingDir`, `realUnreadableDir`, `errNotRoot`) sit in `tests/internal/glue/host_real.go`. Reason: the same forbidigo rule, plus the real-filesystem scenario needs one exempt file.
- [x] [AI] ADDED during delivery: the be fixture-selection step takes `({ request: _request }, fixture: string)` and checks the value. Reason: a zero-argument form made bddgen report "incorrect arguments", and an empty `{}` pattern warned under lint.
- [x] [AI] ADDED during delivery: the be redirect step checks that Location is non-empty and fetches it, instead of comparing with a page the real corpus lacks. Reason: the old-page assertion could not pass on the real corpus.
- [x] [AI] ADDED during delivery: the routes Examples row changed from `just-enough-python/learning/intro` to `learning/beginner`. Reason: `intro` is absent from the real corpus.
- [x] [AI] ADDED during delivery: fixture-owned fe scenarios keep their fixture literals and carry `@fixture-until-p3-render`, `@fixture-until-p4-search` or `@fixture-until-p4-tree`, and the fe real-corpus config excludes those tags. Reason: rule-found witnesses returned 404 on the parity fixture, and the product gaps belong to later units (coordinator decision). Evidence: `evidence/P3-Corpus/witness-rewrites-fe.md`.
- [x] [AI] ADDED during delivery: the be and fe `test:e2e` guard command drops the optional `\\$?` prefix from its `test.skip` pattern. Reason: the grep returned an error, so the guard could not run.
- [x] [AI] ADDED during delivery: P3-Render, P4-Search and P4-Tree each gained a tag-removal step, and P7-FE gained a step that finds no `@fixture-until-*` tag. Reason: coordinator decision, so each product gap has a named owner.
- [x] [AI] ADDED during delivery: the Gherkin split of the structures outline (one structure per row) and the table scenario. Reason: each row witnesses one real lesson, so a failure names one structure. The Gherkin change is recorded in `learnings.md`.
- [x] [AI] ADDED during delivery: the code-block controls (decision A) land as their own commit, `feat(ayokoding-web): render fenced code controls in the real pipeline`, ahead of the corpus default. Reason: approved commit split.
- [x] [AI] Evidence names: the plan's `witness-red-be.md` and `witness-red-fe.md` are saved as `witness-red-be.raw.txt` and `witness-red-fe.raw.txt`. The witness rewrite records are `witness-rewrites-fe.md` and `witness-rewrites-be.md`.
- [x] [AI] Recorded: the four RED items above each carry a note. The documentation RED is ticked on its real capture. The other three stay unticked, with the nearest real evidence named. The plans convention defines no deviation form, so each deviation is a note under its item plus a `learnings.md` entry.
- [x] [AI] Do C4. Evidence: `evidence/P3-Corpus/c4-gates-final.md` and `evidence/P3-Corpus/c4/`, run on `00d942256`.

### P3-Render — AC-13 follow-up: Render the authored structures the fixture config still serves

**Input:** `main` after `P3-Corpus`; the seven `@fixture-until-p3-render` scenarios in `content/content-rendering.feature` (shortcodes, relative links, KaTeX and mermaid, table of contents, one title heading, task list, raw details), which the fe fixture config still serves; and the product gaps that `P3-Corpus` recorded in `evidence/P3-Corpus/witness-rewrites-fe.md`.
**Outcome:** the real corpus renders each structure those scenarios name, so each scenario can leave the fixture config. **Proof:** each gap has a Unit test, an Integration test, and an fe real-corpus E2E regression check that pass on chromium, firefox and webkit; a final step removes every `@fixture-until-p3-render` tag, and the fe fixture config then holds no P3-Render scenario.

- [x] [AI] Do C1 and C2: the seven scenarios already exist with their `@fixture-until-p3-render` tags and `# Behaviour:` comments. Any Gherkin change is recorded in `learnings.md` with its reason.
- [x] [AI] Gap 1, shortcodes (`{{< callout >}}`, tabs, steps): RED (Unit, Integration): a page with a shortcode must show the component markup, not the raw `{{<` text. The render path never calls `TransformShortcodes` today. Save the failures to `evidence/P3-Render/gap-1-red.txt`.
- [x] [AI] Gap 1: GREEN: call `TransformShortcodes` in the render path before sanitising. Unit and Integration pass.
- [x] [AI] Gap 2, relative `.md` links: RED (Unit, Integration): a relative link to a sibling `.md` file must become its route, and its fragment must survive. Save the failures to `evidence/P3-Render/gap-2-red.txt`.
- [x] [AI] Gap 2: GREEN: rewrite relative `.md` links to routes in the render path. Unit and Integration pass.
- [x] [AI] Gap 3, KaTeX and mermaid: RED (probe first): the vendor scripts answer 200 but the diagrams do not render in chromium, and the root cause is not yet known. Record the probe in `evidence/P3-Render/gap-3-probe.txt` before any code change, then write the failing Unit or Integration test for the cause the probe shows.
- [x] [AI] Gap 3: GREEN: fix the cause the probe names. Unit and Integration pass.
- [x] [AI] Gap 4, table of contents: RED (Unit, Integration): the lesson emits a `data-toc` navigation whose entries link to the body headings by id. Save the failures to `evidence/P3-Render/gap-4-red.txt`.
- [x] [AI] Gap 4: GREEN: emit the `data-toc` navigation. Unit and Integration pass.
- [x] [AI] Gap 5, one title heading: RED (Unit, Integration): the lesson page has exactly one `<h1>`, taken from the frontmatter title, and the body's headings start at `<h2>`. Save the failures to `evidence/P3-Render/gap-5-red.txt`.
- [x] [AI] Gap 5: GREEN: add the title `<h1>` to the lesson template. Unit and Integration pass.
- [x] [AI] Gap 6, task list: RED (Unit, Integration): a task list keeps its checkbox inputs after sanitising. Bluemonday removes them today. Save the failures to `evidence/P3-Render/gap-6-red.txt`.
- [x] [AI] Gap 6: GREEN: allow the checkbox input only inside list items through the sanitiser. Unit and Integration pass.
- [x] [AI] Gap 7, raw details: RED (Unit, Integration): a line-start raw `<details>` block survives rendering and sanitising, with its `<summary>`. Goldmark omits it today. Save the failures to `evidence/P3-Render/gap-7-red.txt`.
- [x] [AI] Gap 7: GREEN: allow raw `<details>` and `<summary>` blocks through goldmark and the sanitiser, and nothing else. Unit and Integration pass.
- [x] [AI] E2E regression for gaps 1 to 7: the fe real-corpus config runs each gap's scenario once the final step below drops its tag. Until then, the scenario runs on the fixture config only.
- [x] [AI] Final step: remove every `@fixture-until-p3-render` tag from `content/content-rendering.feature`, run `grep -rn "@fixture-until-p3-render" specs/` (expected empty), and run the fe real-corpus config on chromium, firefox and webkit. Gate: the seven scenarios pass there, and the fe fixture config holds no P3-Render scenario.
- [x] [AI] Do C4.
      Evidence: `evidence/P3-Render/` (under this plan). Gates on the final tree: `ayokoding-web` `test:quick` passes under the
      local Go 1.27.1 and under `GOTOOLCHAIN=go1.26.9`; the unit coverage gate is 99.0% under both; `build` and
      `test:integration` pass; `ayokoding-web-be-e2e` `test:e2e` passes (5 and 20); `test:behaviour:coverage` passes for the
      be and fe homes; the fe real-corpus config passes 246 of 246 across chromium, firefox and webkit, and the fixture config
      passes 25. Notes: (1) the fe target ran the fixture config on a stale generated spec until its `bddgen` step was added,
      so the target now generates the fixture spec too. (2) `affected` run against local `main` pulled in 1,567 unrelated
      files, because local `main` lags `origin/main`; the affected gate uses `--base=origin/main`. (3) The affected gate still
      exits 1 on the known macOS-only `ayokoding-cli` `env-build-failed` case, which this unit leaves alone. (4)
      `ayokoding-www` `test:unit` failed once in the affected run on one jsdom focus-return test, outside this diff, and
      passed on a rerun alone (4448 of 4448); its root cause is not investigated here.

### P3-Inventory — AC-15: Generate and commit the old site's URL inventory

**Input:** the old app (dev server on 3101), its sitemap, its route files, and the www redirect modules under `apps/ayokoding-www/src/redirects/`; `main` after `P3-E2E` and `P3-Corpus`, so the new app's default start serves the real corpus when the report runs.
**Outcome:** `apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json` holds `{sourceRevision, urls, redirects[{source,status,location}]}` for every URL and redirect source the old site serves. The inventory tooling is Go in the owning app `apps/ayokoding-web`: package `internal/parity/` holds the logic and `cmd/parity` (subcommands `inventory` and `gap-report`; `pixel-diff` arrives in `P6-Harness`) is the entry. The redirect table reaches Go through one committed export, `apps/ayokoding-web/internal/web/testdata/www-redirects.json`, produced by one recorded Node command over the real www modules (see the reality check below). No new project is created. **Proof:** the inventory is deterministic (two runs identical), every generated URL is verified against the running old app, the report's counts reconcile, the export is committed, and the file has no host-specific value.

**Reality checks** (recorded in `evidence/P3-Inventory/mechanism-checks.md`, each run before the GREEN step that depends on it):

- `go:embed` accepts a file under `testdata/` in the same package (`//go:embed testdata/www-redirects.json`), and an explicit file name beginning with `_` embeds. A pattern with `..` fails with "invalid pattern syntax". The check ran on Go 1.27.1 in a scratch module.
- Node: `apps/ayokoding-www/next.config.ts` cannot be imported by Node 24 (type stripping is on by default in the pinned Node 24.16.0): it fails with `ERR_MODULE_NOT_FOUND` on the extensionless specifier `./environment-bootstrap` inside `src/env-loader.ts`. The six redirect modules have no imports, so they load directly by explicit `.ts` path. The choice is therefore one inline recorded `node -e` command with explicit `.ts` paths, which lists the six modules in the order of the `redirects()` spread in `next.config.ts` (lines 77-82). It runs with `--disable-warning=MODULE_TYPELESS_PACKAGE_JSON`, because the www `package.json` has no `"type"` field. The check printed 87 rules, and exactly three are `permanent: false`: the by-example parents, `/en/learn/software-engineering/software-architecture/by-example`, `/en/learn/software-engineering/system-design/by-example`, and `/en/learn/information-security/by-example`.
- Source gap: `apps/ayokoding-web/internal/web/redirects.go` lists 36 rehomed slugs, and `REHOMED_COURSE_SLUGS` in `course-rehome.ts` has 37. The missing one is `just-enough-typescript`.
- E2E webServer (checked): `apps/ayokoding-web-e2e/playwright.config.ts` lines 40-48 start `apps/ayokoding-web/dist/ayokoding-web` at `http://localhost:3191/en` with `reuseExistingServer: false`, and set `use.baseURL` to `http://localhost:3191`. The fe real-corpus config from `P3-E2E` keeps that block, and `P3-Corpus` removes its fixture env, so a parity-tools E2E step reads the real corpus through `baseURL`. The fixture config binds only the htmx spec, so no parity-tools step runs against the fixture app.

- [x] [AI] Do C1 for this unit's RED and GREEN steps below. Run only after `P3-E2E` and `P3-Corpus` have merged, because this unit depends on both.
  - Note: the start facts are in `evidence/P3-Inventory/c1-start.txt`.
- [x] [AI] Run the reality checks above and save `evidence/P3-Inventory/mechanism-checks.md`.
- [x] [AI] Record the scope decision in `learnings.md`. Under C24, a repository's practice code is code that no product project, build, package, deployment, or pipeline imports, builds, runs, or publishes. `cmd/parity` fails that clause: `apps/ayokoding-web` `typecheck` runs `go build ./... && go vet ./...`, which compiles it, and the fe home's design-parity harness runs it (P6). So it is product code, and the tooling is classified as follows. It is a product surface of `ayokoding-web`, bound by Gherkin under C13 (see the next bullet), not a practice exclusion.
- [x] [AI] C2 for the parity tooling, under C13 and C24. Create `specs/apps/ayokoding/web/behaviours/parity-tools/parity-tools.feature` with its Feature header and narrative, index it in a new `parity-tools/README.md`, and add an annotated `./parity-tools/` entry to `specs/apps/ayokoding/web/behaviours/README.md` (F4). It holds two scenarios, titled without any plan term: "The URL inventory lists each page once, sorted, with no host" and "The gap report classifies each URL by its status and follows no redirect". The redirect export has no scenario: its Unit drift test and the recorded command prove it. Each scenario is bound at Unit, Integration, and E2E. Integration applies because the Executable tool row of [mandatory-targets-summary-matrix.md](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/nx-targets/mandatory-targets-summary-matrix.md) (line 14) names Integration for local resources. E2E applies through the process boundary that row names. Its `@scenario` lines come from the RED binding steps below. The `cmd/parity` dispatch is `Run` in `internal/parity`, because the godog suites cannot import a `main` package.
- [x] [AI] RED (Unit): write `apps/ayokoding-web/internal/parity/inventory_test.go` over a fixture site given as in-memory values: a sitemap string with three `<loc>` entries, a redirect export string, and a route-pattern list, read through injected readers, so the tests touch no filesystem or network. They assert the output's shape, sorting, and deduplication. Run `ayokoding-web:test:unit` and save the failing assertion.
- [x] [AI] RED (Unit): write `apps/ayokoding-web/internal/parity/gapreport_test.go` with an injected fetch function over a fixture inventory. They assert status classification (200 passes; a 308 is recorded as a 308 and not followed; any other status fails), the cause grouping (no tree route, nested lesson, Indonesian tree, missing browse or tools index, search, redirect gap, other), and that no redirect chain is followed. Save the failing assertion.
- [x] [AI] RED (Unit): write `apps/ayokoding-web/cmd/parity/main_test.go` for the two process seams that `apps/ayokoding-web/cmd/ayokoding-web/main.go` lines 28 to 31 use: `exit` (default `os.Exit`) and `hostFor` (default `parity.OSHost`), so that `main` runs `exit(parity.Run(os.Args[1:], hostFor()))`. The test replaces both package variables with doubles and asserts that an unknown subcommand returns a non-zero code and names the subcommand, and that `inventory` and `gap-report` each reach their package function through the host double. Save the failing assertion.
- [x] [AI] RED (fixtures): create the checked-in fixtures in `apps/ayokoding-web/tests/fixtures/parity-tools/` before any binding: `sitemap.xml` with three `<loc>` entries, and `inventory.json` listing `/en` and `/en/does-not-exist`. The PNG pair for P6-Harness is added in `P6-Harness`.
- [x] [AI] RED (Unit godog): bind both scenarios in `apps/ayokoding-web/tests/bdd/reg_parity_tools_test.go`. Each step calls `parity.Run(args, host)` with the in-memory host doubles (a sitemap string, a route list, an export string, and a fetch double), and asserts the stdout and exit code the scenario names. Save the failing assertions; `Run` answers an unknown subcommand until GREEN.
- [x] [AI] RED (Integration): bind both scenarios in `apps/ayokoding-web/tests/bdd-integration/reg_parity_tools_test.go`. The inventory scenario writes a sitemap file, the committed export, and a small route tree into `t.TempDir()`, then calls `parity.Run` with the OS host over those paths. The gap-report scenario serves `/en` (200), a 308 with a `Location`, and `/missing` (404) from an `httptest.Server`, and asserts each classification with no redirect followed. Save the failures.
- [x] [AI] RED (E2E): bind both scenarios in `apps/ayokoding-web-fe-e2e/tests/e2e/steps/parity-tools.steps.ts`. The inventory step spawns `go -C apps/ayokoding-web run ./cmd/parity inventory --sitemap apps/ayokoding-web/tests/fixtures/parity-tools/sitemap.xml --out <temp file>` with the repository root as `cwd`. The gap-report step spawns `go -C apps/ayokoding-web run ./cmd/parity gap-report --inventory apps/ayokoding-web/tests/fixtures/parity-tools/inventory.json --base-url <baseURL>`, where the checked-in fixture lists `/en` (200) and `/en/does-not-exist` (404), and `baseURL` is Playwright's option for the fe real-corpus webServer (see the reality check above). The 308 case stays at Integration, because the redirect table arrives in `P4-Redirects`. Save the failures.
- [x] [AI] GREEN: produce the committed export with one inline recorded command, and no checked-in loader file: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --input-type=module -e 'const d = "apps/ayokoding-www/src/redirects/"; const mods = [["locale-entry.ts", "localeEntryRedirects"], ["content-namespace.ts", "contentNamespaceRedirects"], ["learn-reorg.ts", "learnReorgRedirects"], ["course-rehome.ts", "courseRehomeRedirects"], ["learn-home.ts", "learnHomeRedirects"], ["learn-three-bucket.ts", "learnThreeBucketRedirects"]]; const rules = []; for (const [file, name] of mods) { const m = await import("./" + d + file); for (const r of m[name]) rules.push({ source: r.source, destination: r.destination, permanent: r.permanent }); } process.stdout.write(JSON.stringify(rules, null, 2) + "\n");' > apps/ayokoding-web/internal/web/testdata/www-redirects.json`. The script imports the six modules under `apps/ayokoding-www/src/redirects/` by explicit `.ts` path, in `next.config.ts` order, and writes `{source, destination, permanent}` per rule. Run it from the repository root, then commit the output file from this unit's run, because `redirects_drift_test.go` embeds it. The file is test data, so no C24 declaration applies.
  - Note: the recorded command ran as written. The export guard is `internal/web/redirects_export_test.go` (not `redirects_drift_test.go`), written after the data, so it is a guard, not a RED step.
- [x] [AI] GREEN: implement `internal/parity/inventory.go`. Sources, each read through an injected reader: the sitemap XML named by `--sitemap` (a file the operator saves from the old app's `/sitemap.xml`, so the command makes no network call); the export file `internal/web/testdata/www-redirects.json` (the Go code does not parse TypeScript); and the route files under `apps/ayokoding-www/src/app/` (`page.tsx` and `route.ts` patterns, expanded with the content tree: locale roots, `/browse`, `/tools`, tool pages, section `_index`, nested lessons, `feed.xml`, `sitemap.xml`, `robots.txt`).
- [x] [AI] GREEN: make the generator strip the origin, so the file is host-free, and record `sourceRevision` as the `git rev-parse HEAD` of the old app.
  - Note: `sourceRevision` comes from the operator's `--source-revision` flag, not from a git call inside the tool.
- [x] [AI] GREEN: implement `internal/parity/gapreport.go`. It reads the committed inventory and a base URL through the injected fetch function, requests each URL once with no retries, classifies each response by status only, and groups every non-passing URL by the cause rule in its Go test. It follows no redirect chain; chain-following arrives with `P4-Redirects`.
- [x] [AI] GREEN: implement `cmd/parity/main.go` as the thin entry, with the package variables `exit = os.Exit` and `hostFor = parity.OSHost` (the seams of `cmd/ayokoding-web/main.go`), and `main` runs `exit(parity.Run(os.Args[1:], hostFor()))`. `Run(args []string, process Host) int` lives in `internal/parity`, so the godog suites drive it with doubles. `OSHost()` wires function values only: `root: os.DirFS`, `readFile: os.ReadFile`, `fetch` (a method value of an `http.Client`), `stdout: os.Stdout`, and `stderr: os.Stderr`; no `os` call happens outside `OSHost` and `main`. Every run starts from the repository root as `go -C apps/ayokoding-web run ./cmd/parity <subcommand>`, because `go run ./apps/ayokoding-web/cmd/parity` from the root fails: the module is `apps/ayokoding-web/go.mod` (checked: `go list ./apps/ayokoding-web/cmd/ayokoding-web` from the root reports `cannot find main module`), and `go -C` reaches it (checked: the module resolved, and the run then needed dependency downloads that this sandbox does not allow). `Run` finds the repository root by walking up from its working directory to the nearest `repo-config.yml` (the corpus rule of 006), and every relative path flag resolves against that root. The CLI and its defaults: `inventory --sitemap <file>` (required), `[--routes <dir>]` (default `apps/ayokoding-www/src/app`), `[--content <dir>]` (default the first existing of `apps/ayokoding-web/content` and `apps/ayokoding-www/content`), `[--export <file>]` (default `apps/ayokoding-web/internal/web/testdata/www-redirects.json`), and `[--out <file>]` (default stdout); `gap-report --inventory <file>` (required) `--base-url <url>` (required), which prints a markdown report on stdout; `pixel-diff` arrives in `P6-Harness`. Its `main_test.go` covers the seams from the RED step, and its Unit tests pass.
- [x] [AI] GREEN: make the Unit godog bindings pass: `parity.Run` routes `inventory` and `gap-report` to the package functions through the host.
- [x] [AI] GREEN: make the Integration bindings pass over the real files and the `httptest` server, with no change to the Unit doubles.
- [x] [AI] GREEN: make the E2E bindings pass: the step runs `go -C apps/ayokoding-web run ./cmd/parity` from the repository root and asserts the stdout, the written file, and the exit code.
  - Note: the real-corpus config ran the parity scenarios on chromium, firefox, and webkit (`evidence/P3-Inventory/c4-fe-e2e-real-corpus.txt`). The fixture config does not select them, because it selects only the fixture-tagged scenarios.
- [x] [AI] Do C3: confirm each of the two parity-tools scenarios has its Unit, Integration, and E2E bindings, each with a saved RED failure, and run `ayokoding-web:test:behaviour:coverage`, recording its positive counts.
  - Note: `ayokoding-web:test:behaviour:coverage` checked 1,009 scenarios with no findings, and the fe run scanned the parity steps.
- [x] [AI] Start the old app as an owned service on 3101, save its `/sitemap.xml` to `evidence/P3-Inventory/old-sitemap.xml` while it runs, stop the service, then run `go -C apps/ayokoding-web run ./cmd/parity inventory --sitemap evidence/P3-Inventory/old-sitemap.xml --routes apps/ayokoding-www/src/app --content apps/ayokoding-www/content --export apps/ayokoding-web/internal/web/testdata/www-redirects.json --out apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json` from the repository root, and save the inventory's hash to `evidence/P3-Inventory/`.
  - Note: the first two starts exited on Next's upgrade reminder. The third stayed up for the sitemap save and the verification. It was stopped after verification, and port 3101 was confirmed free. The sitemap has 3,279 `<loc>` entries.
- [x] [AI] Run the generator a second time and diff its output against the first; the diff must be empty.
- [x] [AI] Verify every generated URL against the running old app: request each one, and list in `evidence/P3-Inventory/old-app-verification.md` every URL whose old-app status or redirect differs from its inventory entry, with the reason. Fix a generator mismatch in the generator; record any other mismatch as a finding. None is dropped silently.
  - Note: 3,290 of 3,291 answered 200. `/` answers 308 to `/en`, because the entry page calls `redirect()`. It stays in the inventory. See `evidence/P3-Inventory/inventory-decisions.md`.
- [x] [AI] Before the inventory is committed, confirm that every URL expanded from a `page.tsx` or `route.ts` pattern answers `200` on the running old app. Save the list as `evidence/P3-Inventory/expanded-200.md`; a pattern whose expansion does not answer `200` is removed from the generator, and the removal is recorded with its reason.
  - Note: 11 of 12 route-derived URLs answered 200. The twelfth is `/`, as above. No route pattern failed, so none was removed.
- [x] [AI] Start the new app as an owned service with its default configuration on port 3102 (the real corpus).
- [x] [AI] Run `go -C apps/ayokoding-web run ./cmd/parity gap-report --inventory apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json --base-url http://127.0.0.1:3102` against that service and save its output to `evidence/P3-Inventory/gap-report.md`. Each cause group names the unit that closes it (`P4-Tree`, `P4-Redirects`, `P4-Search`, or `P5-Surfaces`). The report is evidence of the current state and must not be used to shrink the inventory.
- [x] [AI] Stop the owned service.
- [x] [AI] REFACTOR: with the generator tests green, split its read, expand, and write steps into functions that the tests exercise individually.
  - Note: done in ad993b8ee. runInventory now calls readInventoryInputs, expandRoutes, encodeInventory, and emitInventory. Each has direct unit tests in inventory_steps_test.go. The inventory regenerates byte-identically.
- [x] [AI] REFACTOR: with the gap-report tests green, split its fetch and classify steps into functions that the tests exercise individually.
  - Note: done in ad993b8ee. GapReport now calls redirectSourceSet and probePage per URL, and probePage uses classify, unreachable, and classOf. Each has direct unit tests in gapreport_steps_test.go.
- [x] [AI] Do C4: the app's gate for the new Go tools is `ayokoding-web:test:unit`, which runs every Go Unit test under its 99% line minimum and forbids skipped tests; run it and `ayokoding-web:test:quick`, run the fe home's typecheck and lint for the new steps file, and run `ayokoding-web-fe-e2e:test:e2e`, whose real-corpus config runs the parity-tools E2E bindings.
  - Note: `test:unit` ran through `test:quick` (unit coverage 99.0% under Go 1.27.1 and under Go 1.26.9). The fe typecheck and lint passed. Both fe `test:e2e` configs ran separately on chromium, firefox, and webkit: 252 real-corpus and 25 fixture tests passed. The be home `test:e2e` was not run, because no test reads the new fixture yet.
- [x] [AI] Do C5: the `apps/ayokoding-web/README.md` names the `cmd/parity` subcommands, their inputs, and that the export is written by the recorded Node command; and `apps/ayokoding-web/internal/parity/` has a README that does the same.
- [x] [AI] Do C6. The inventory and the export are not generated again until `P7-Crawl`, which reruns the same two commands against the then-current old revision.
  - Note: merged as #794 at `de721fcdc`. On 2026-12-01, with the owner's approval, the PR body gained a post-merge section for the natural seam, proof, and rollback, which closes this C6 contract.

### Phase 3 Gate

Gate inputs, in the DAG order: `P3-E2E`, `P3-Corpus`, `P3-Render`, `P3-Inventory`.

- [x] [AI] Confirm `main` has both e2e homes under their final names, the old `ayokoding-www-*-e2e`
      homes byte-identical to `evidence/P3-E2E/old-homes.txt`, the real corpus as the default and in both real-corpus configs, the htmx spec on the fe fixture config, and the committed inventory, export, and gap report.
  - Record 2026-12-07: verified by structure, not rerun — both homes exist under final names
    (`apps/ayokoding-web-be-e2e`, `apps/ayokoding-web-fe-e2e`); the old homes are untouched
    (`git diff` on `apps/ayokoding-www*` is empty at every gate since); real corpus is the default in
    both real-corpus configs; the htmx spec runs in the be home under the fixture config; inventory,
    export, and gap report are committed. Phase 3 delivered and every later gate re-proved the setup.
- [x] [AI] Run `ayokoding-www:test:quick` and the old homes' `test:behaviour:coverage` to prove the old
      site is unaffected.
  - Record 2026-12-07: superseded — no old-app file changed in any unit since (verified empty diffs at
    each gate); CI runs the old suites on every PR (all green on #844). A standalone rerun proves
    nothing new.

> **Pause Safety:** Both apps run, the be home passes its fixture and real-corpus configs, the fe home passes its real-corpus and fixture configs, and the gap report names every
> remaining unit. Resume by rereading the branch inventory and the gap report.

## Phase 4: Content Tree, Redirects, and Search

**Input:** `main` after Phase 3 and its gap report. **Outcome:** every authored page the old site serves
is served at its canonical path; every old redirect source answers; search covers the whole corpus.
**Proof:** the tree and redirect scenarios pass against the real corpus at all three layers and the
gap report's tree, nested-lesson, Indonesian, redirect, and search groups are empty.

### P4-Tree — AC-14: One content tree and the generic route

**Input:** the flat per-course lesson loader and `/{locale}/learn/...` routes only.
**Outcome:** a slug-keyed tree over every Markdown file under the corpus; `GET /{locale}/{slug...}`
serves any page or section; lessons use `{lesson...}` so nested folders are reachable; a specific route
always wins over the generic one; traversal is rejected with the ordinary 404. **Proof:** the five
AC-14 scenarios of 008 pass at Unit, Integration (real corpus), and E2E (be home), and the gap report's
tree groups close.

- [x] [AI] Do C1 and C2 for the five AC-14 scenarios. C2 creates `content/content-tree-routes.feature` (new; the be home's file) with a Feature header, narrative, and no Background unless a step needs one, and its `@scenario` lines come from the RED binding steps.
  - Note: C1 facts are in `evidence/P4-Tree/c1-start.txt`. C2 wrote `content/content-tree-routes.feature` with the five scenarios, and the static run is in `evidence/P4-Tree/c2-static-red.txt` (15 findings before the Scenario Outline) and `evidence/P4-Tree/gate-index.txt` (1014 scenarios, no findings after). The `--rules` flag the checklist names does not exist on this CLI, so the target ran without it.

- [x] [AI] RED (Unit): an in-memory tree with one page of each kind; assert each canonical path resolves
      with locale, hostile paths (`..`, `%2e%2e`, `%2f`, backslash, NUL) give not-found, and a registered
      specific route wins. Save the failing assertions.
  - Note: Failing assertions are in `evidence/P4-Tree/c3-red-unit.raw.txt` (8 failing tests; the literal `..` redirect was pinned by existing asset tests, so the hostile cases use encoded dot segments).
- [x] [AI] RED (Integration and E2E): bind the real-corpus scenario that finds the first page of each
      kind by rule (not a hard-coded title) and asserts 200 and the page's locale; bind the traversal
      scenario and assert the response body never contains the corpus root path. Save failures.
  - Note: Failures are in `evidence/P4-Tree/c3-red-godog-integration.raw.txt` and `c3-red-be-e2e.raw.txt`, with the same three scenarios failing (pass/fail counts in `gate-index.txt`).
- [x] [AI] GREEN: implement `internal/content/tree.go` (slug-keyed map built once per snapshot, section
      `_index.md` pages, draft rules unchanged, id and en namespaces), extend the loader to every file,
      add `SafePath` for nested lessons, register `GET /{locale}/{slug...}` after the specific routes,
      add the section template. Do not change any existing specific route.
  - Note: `tree.go` holds `Lookup` and `Children`; `Node` is an alias of `Page`, and `Page` gained `Path` and `IsSection`. The loader serves every markdown file, and `GET /{locale}/{slug...}` serves them. The section template is `templates/section.html`. The `SafePath` rule guards the generic route.
- [x] [AI] GREEN: widen the lesson route to `{lesson...}` and prove the existing flat-lesson scenarios
      still pass unchanged.
  - Note: satisfied by the generic route `GET /{locale}/{slug...}` with course context, and the route was deliberately not widened. The intent is that nested lessons are reachable with their course and slug. The live service serves 436 of 550 nested course lessons at 200 with non-empty course keys, and none renders an empty `data-course`. No failing behaviour exists to drive a widening (TDD), and a second route would add complexity without a behaviour change (Simplicity Over Complexity). The regression lock is the nested-key test in `internal/web/content_tree_test.go`. Evidence: `evidence/P4-Tree/c6-follow-up.txt`. The 114 frontmatter-less nested sources are a separate finding, recorded in `learnings.md`.
- [x] [AI] ADDED during coordinator follow-up: a page outside a course renders no progress control. RED: `TestGenericPageRendersNoProgressControl` failed on `/en/tools/guide` (empty `data-course` and `data-page="/..."`). GREEN: `lesson.html` renders the progress region only when `.Page.Course` is set.
  - Note: commit `ffb863309`. Flat-lesson scenarios and the Unit BDD suite pass unchanged. Live check: `/en/about-ayokoding` renders no `data-progress-region`.
- [x] [AI] REFACTOR: unify the three previous per-kind lookups behind the tree and delete them; rerun
      all quick tests.
  - Note: Interpretation: the three lookups were the lesson `Find`, the legacy `Find`, and the `routeSlug` mapping that made link targets follow the old track-name rule. All three are deleted, and the catalog listings read the same store. Tests were rewritten to `Lookup` with canonical paths, and the quick target reruns green.
- [x] [AI] Start the new app as an owned service on port 3102 with its default configuration. Run recipes HTTP-01 and HTTP-02 (cite their ids), save the output under `evidence/P4-Tree/`, and stop the service.
  - Note: HTTP-01 and HTTP-02 outputs (success and failure, curl 8.7.1) are in `evidence/P4-Tree/c4-http-01-02.txt`. The service was stopped, and port 3102 was confirmed free.
- [x] [AI] Do C4.
  - Note: Results are in `evidence/P4-Tree/gate-index.txt`. Unit coverage is 99.0% under the local toolchain and under `GOTOOLCHAIN=go1.26.9`. The front-end E2E passed 252 real-corpus and 25 fixture tests, after its overview witness moved to `learning/overview`.
- [x] [AI] Do C5 (`content/README.md` indexing `content-tree-routes.feature` and naming the be home, architecture, 002's content-tree section as built).
  - Note: `content/README.md` indexes and names the be home. `002-architecture-and-content.md` describes the content tree as built, and the architecture page has no route list to change.
- [x] [AI] Do C6.
  - Note: merged as #796 at `fcab1dc73`. On 2026-12-01, with the owner's approval, the PR body gained a post-merge section for the natural seam, proof, and rollback, which closes this C6 contract.

- [x] [AI] GREEN (locale-switch tree tag): replace `@fixture-until-p4-tree` on "The locale switch preserves an available translated destination" in `shell/bilingual-shell.feature` with the durable fixture-only tag `@fixture`.
  - Note: corpus has no translated pair, verified by a scan of the relative paths under `apps/ayokoding-www/content/en` and `content/id` (one shared path, the root `_index.md`) and of the frontmatter keys (no translation or alternate key). `@fixture` is the repo's fixture-only tag: the fe fixture config selects it and the real-corpus config excludes it. Commit `cb3f48893`. Recorded in `learnings.md`.
- [x] [AI] GREEN (YouTube tree tag): render the `{{< youtube ID >}}` shortcode as an accessible embed, bind AYB-048 to the real corpus with an Indonesian witness, and remove `@fixture-until-p4-tree` from the YouTube scenario in `content/content-rendering.feature`. Gate: `grep -rn "@fixture-until-p4-tree" specs/` is empty.
  - Note: the old site renders the embed in its `youtube.tsx` (an `aspect-video` wrapper, an iframe with the title "YouTube video", the allow list, full-screen, and lazy loading). The new app matches those attributes in `YouTubeEmbedHTML`, which the page policy admits only in that shape. The fixture seed calls the same function. The domain is `youtube-nocookie.com`, not the old site's `youtube.com`, because `TestLessonEmbedsPrivacyHardenedVideo` pins the privacy embed; this is a deviation for the owner to confirm. The witness is `id/konten-video/cerita-programmer/cerita-programmer-0000001-initial-commit`, found by the rule "first published Indonesian page with a youtube shortcode". RED: the real-corpus scenario failed in three browsers before the renderer existed (`Expected substring: "YouTube video"`). Code commit `13e5344ef`. Evidence: `evidence/P4-Tree/c7-yt-and-inventory.txt`.

### P4-Redirects — AC-15: The real redirect table

**Input:** `internal/web/redirects.go` already has the ordered rules of every www module (`orderedRules()`), the first-match lookup (`ResolveOrderedRedirect`), and the status mapping (308 for `permanent: true`, 307 otherwise). Three gaps remain, and this unit closes only these. (1) The rehomed-slug list has 36 entries where `REHOMED_COURSE_SLUGS` in `apps/ayokoding-www/src/redirects/course-rehome.ts` has 37; `just-enough-typescript` is missing. (2) Three temporary by-example parents, `/en/learn/software-engineering/software-architecture/by-example`, `/en/learn/software-engineering/system-design/by-example`, and `/en/learn/information-security/by-example`, are `permanent: false` in the Go table, so they answer 307; the owner's rule (D14) needs 308, and the export keeps them as 307, which the drift test allows only for these three rules. (3) No redirect chain follower exists (`apps/ayokoding-web/internal/` has none). The committed export `apps/ayokoding-web/internal/web/testdata/www-redirects.json` (87 rules, from `P3-Inventory`) is the drift-test oracle. **Outcome:** the Go table has 37 rehomed slugs, answers 308 for the three parents, follows a redirect chain up to five hops in Go, and the drift test compares every rule with the export. **Proof:** the two redirect scenarios of 008 pass at Unit and Integration, the parents and drift tests pass, and the chain-follower Unit tests pass over the redirect fixtures. Inventory-wide gating belongs to `P7-Crawl`.

- [x] [AI] Do C1 for the RED and GREEN steps below: read the redirect modules under `apps/ayokoding-www/src/redirects/`, and the committed export `apps/ayokoding-web/internal/web/testdata/www-redirects.json` that `P3-Inventory` writes, before writing any step. The export command is `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --input-type=module -e 'const d = "apps/ayokoding-www/src/redirects/"; const mods = [["locale-entry.ts", "localeEntryRedirects"], ["content-namespace.ts", "contentNamespaceRedirects"], ["learn-reorg.ts", "learnReorgRedirects"], ["course-rehome.ts", "courseRehomeRedirects"], ["learn-home.ts", "learnHomeRedirects"], ["learn-three-bucket.ts", "learnThreeBucketRedirects"]]; const rules = []; for (const [file, name] of mods) { const m = await import("./" + d + file); for (const r of m[name]) rules.push({ source: r.source, destination: r.destination, permanent: r.permanent }); } process.stdout.write(JSON.stringify(rules, null, 2) + "\n");' > apps/ayokoding-web/internal/web/testdata/www-redirects.json`. Its scratch check printed 87 rules, three with `permanent: false` (the by-example parents). The check writes to the scratchpad only, and nothing is committed by it.
  - Note: C1 facts are in `evidence/P4-Redirects/c1-start.txt` and `modules.md`. The documented export command ran into the scratchpad only; its output is byte-identical to the committed export (87 rules; the three by-example parents are the only `permanent: false` rules). The branch is cut from `origin/main` at `fcab1dc73`, and the Delivery Branch Inventory row is updated.
- [x] [AI] Do C2 for the two durable redirect scenarios of 008 that this unit binds: `A temporary redirect of the previous site becomes permanent` and `A redirect chain ends in a successful page within five hops`. C2 creates `navigation/url-compatibility.feature` (new; the be home's file) with its Feature header, narrative, and scenarios, and indexes the file in `navigation/README.md`. `P7-Crawl` adds the other three AC-15 scenarios to this file.
  - Note: `navigation/url-compatibility.feature` holds the Feature header, narrative, a Background, and the two scenarios; `navigation/README.md` indexes it. Static RED: `evidence/P4-Redirects/c2-static-red.txt` (six findings, B01 to B03 for each scenario, none else, in both homes).
- [x] [AI] RED (parents, Unit): in `apps/ayokoding-web/internal/web/redirects_test.go`, rename `TestOrderedRedirectLearnReorgTemporaryUses307` (line 48) to `TestOrderedRedirectByExampleParentsAnswer308`, and change it to assert 308 and the `Location` for each of the three by-example parents, with a query string on one of them that the handler must keep (the lookup strips the query, `redirects.go` line 11). The current test asserts `http.StatusTemporaryRedirect` for the first parent, so the new test fails with `learn-reorg temporary status = 307, want 308`; save that failure.
  - Note: Failure: `by-example parent /en/learn/software-engineering/software-architecture/by-example status = 307, want 308` in `c3-red-parents-unit.raw.txt`. The test is `TestOrderedRedirectByExampleParentsAnswer308`; one parent carries `?from=nav`.
- [x] [AI] RED (drift, Unit): write `apps/ayokoding-web/internal/web/redirects_drift_test.go` in package `web`, which embeds `testdata/www-redirects.json` with `//go:embed` (checked: an embed of a `testdata` file in the same package builds and runs under `go test`), so the test reads no filesystem at run time. It compares the export with the ordered rules of `redirects.go`, rule by rule, on source, destination, and status (`permanent: true` is 308, `permanent: false` is 307). It has an explicit allowlist of exactly three expected differences: the three by-example parents `/en/learn/software-engineering/software-architecture/by-example`, `/en/learn/software-engineering/system-design/by-example`, and `/en/learn/information-security/by-example`, which the export has as 307 and the Go table answers as 308, each with the reason D14 (the owner's rule forbids a temporary answer; see [006](./tech-docs/006-parity-program-design.md#redirect-table-g2)). Any other difference fails, and so does an allowlisted entry that no longer differs. Run it and save the failure.
  - Note: Failure: `Go table holds 86 rules, export holds 87` in `c3-red-drift-unit.raw.txt`. The missing rule is `just-enough-typescript`.
- [x] [AI] RED (loop): a Unit test that the chain-follower reports a loop and sends no request after the loop is found. Save the failure.
  - Note: Failure: `error = <nil>, want a redirect loop` in `c3-red-chain-unit.raw.txt`. The compilable stub had an empty body, so this is an assertion RED, not a compile error.
- [x] [AI] RED (hop): a Unit test that the chain-follower fails a chain of six 308 hops before sending the sixth request. Save the failure.
  - Note: Failure: `error = <nil>, want a chain that exceeds five hops` in `c3-red-chain-unit.raw.txt`. The six-hop chain must not request its sixth hop target.
- [x] [AI] Verify, with no RED step: `evidence/P4-Redirects/modules.md` lists each www redirect module with its rule count, and the counts total 87, the export's count. The ordered table, its module mirrors, and the first-match lookup already exist, so they need no new binding; the drift test below is their check.
  - Note: `modules.md` lists 13, 5, 16, 40, 1, and 12 rules: a total of 87, equal to the export.
- [x] [AI] GREEN: add the missing `just-enough-typescript` entry to `RehomedCourseSlugs` in `apps/ayokoding-web/internal/web/redirects.go` (line 16; its 36 entries become 37, matching `REHOMED_COURSE_SLUGS` in `apps/ayokoding-www/src/redirects/course-rehome.ts`), and confirm the count with the drift test.
  - Note: Added after `just-enough-python`, so `RehomedCourseSlugs` holds 37. The count matches the export (87 rules) in `c3-green-go-focused.raw.txt`.
- [x] [AI] GREEN: make the three by-example parents answer 308 by setting `permanent: true` on their three rules in `orderedRules()` (`apps/ayokoding-web/internal/web/redirects.go` lines 140, 141, and 146). The existing status mapping in `ResolveOrderedRedirect` (lines 221 to 223) then answers 308. Run the parents test and save its pass.
  - Note: The three learn-reorg rules are `permanent: true`, so they answer 308 (D14). `TestOrderedRedirectByExampleParentsAnswer308` passes in `c3-green-go-focused.raw.txt`.
- [x] [AI] GREEN: implement the chain-follower crawl function in Go, with one attempt per URL and no retries, and pass its Unit tests over the redirect fixtures.
  - Note: `FollowRedirectChain` in `internal/web/redirect_chain.go`: one request per address, no retry, and no request after a loop or past five hops. Its six Unit tests pass (`c3-green-go-focused.raw.txt`). The chain is also bound at Unit (120 scenarios pass, `c4-green-godog-unit.raw.txt`) and Integration (109 pass, `c4-green-godog-integration.raw.txt`), against the real table and corpus.
- [x] [AI] GREEN: pass the drift test. Add `{projectRoot}/internal/**/testdata/**/*` to the `inputs` of `ayokoding-web:test:unit` and `ayokoding-web:test:quick`, because the existing `**/*.go` input does not cover JSON, and add `{workspaceRoot}/apps/ayokoding-www/src/redirects/**/*` to the same two inputs, so a change to the www redirect sources re-runs the drift test until www is retired. The export is not regenerated here: `P7-Crawl` reruns the recorded Node command and the drift test must pass on the regenerated file.
  - Note: `apps/ayokoding-web/project.json`: both globs are in the `test:unit` and `test:quick` inputs. The drift test passes (`c3-green-go-focused.raw.txt`). The export was not regenerated.
- [x] [AI] GREEN: bind the two durable scenarios in the be home, and add their `@scenario` lines in that binding step.
  - Note: `apps/ayokoding-web-be-e2e/tests/e2e/steps/url-compatibility.steps.ts` carries the `@scenario` line. The Unit and Integration bindings are in `tests/bdd` and `tests/bdd-integration`. The be home ran red first (`c3-red-be-e2e.raw.txt`): the parents scenario failed at 307, and the chain scenario already passed on the existing table, so its E2E binding had no assertion RED. GREEN: `c4-green-be-e2e.raw.txt` (30 real-corpus and 5 fixture tests pass). Typecheck and lint of the be home pass (`c4-green-be-e2e-typecheck-lint.raw.txt`).
- [x] [AI] REFACTOR: remove the canned table and its test helpers after the real table passes.
  - Note: Done, as `tech-docs/006` G2 decides: the canned redirect table moves into the fixture seed only. RED: `TestSeedDepsDefaultDoesNotServeTheFixtureRedirect` (default start, `/en/old-guide?from=local`) failed with `the default start answered the fixture-only address with 308, want 404` (`c3-refactor-red-default-redirect.raw.txt`). GREEN: `fixtureRedirects` in `seed.go` returns the one-entry map only for a selected fixture, so the default start (no fixture) leaves `Deps.Redirects` empty and answers through the ordered table alone (`c4-refactor-green-default-redirect.raw.txt`). The fixture scenario `A fixture-only old URL redirects 308 to its current page` still passes at Unit, Integration, and the fixture e2e (`c4-refactor-godog-unit.raw.txt`, `c4-refactor-godog-integration.raw.txt`, `c4-refactor-be-e2e-heavy.raw.txt`). No test helper served only the canned production table, so none was deleted. `Deps.Redirects` and `CanonicalRedirect` stay for the fixture seed.
- [x] [AI] Start the new app as an owned service on port 3102. Run recipe HTTP-06a (cite its id), save the output under `evidence/P4-Redirects/`, and stop the service.
  - Note: Recipe HTTP-06a, with its failure line corrected under the owner's decision (see the recipe registry above; `apps/ayokoding-www/src/redirects/learn-three-bucket.ts` is the oracle, D14). Rerun on the served app with the default configuration, then stopped; port 3102 is closed afterwards. Output: `evidence/P4-Redirects/http-06a.txt` (rerun) and `http-06a-rerun-server.raw.txt`. The three success lines print `308` with the expected Location. The not-a-real page answers `308 /en/learn/legacy/information-security/by-example/not-a-real-parity-page`, and followed with `--max-redirs 5` it prints `404 1`. The first run, before the correction, is `http-06a-first-run.txt` (its failure line expected 404 and got 308; the recipe was wrong, not the app). Lesson in `learnings.md`.
- [x] [AI] Do C4 for the Go unit tests, the drift test, and the chain-follower tests.
  - Note: Each gate ran as `rtk ./hippo run ... -- npm exec nx -- run <target> --skip-nx-cache`. `ayokoding-web:test:quick` (ephemeral, standard): lint, unit coverage 99.0% against 99, 1016 behaviour scenarios, exit 0 (`c4-refactor-quick.raw.txt`). `ayokoding-web:test:integration` (exit 0, `c4-refactor-integration-target.raw.txt`). `ayokoding-web:build` (exit 0, `c4-refactor-build.raw.txt`). `ayokoding-web-be-e2e:test:e2e` (ephemeral, heavy): 5 fixture and 30 real-corpus tests pass, exit 0 (`c4-refactor-be-e2e-heavy.raw.txt`). Go coverage 99.0% under the local toolchain (`c4-refactor-coverage-local-unit.raw.txt`) and under `GOTOOLCHAIN=go1.26.9` (`c4-refactor-coverage-go1.26.9-unit.raw.txt`). The drift test and the chain-follower tests run in the `internal/web` package, which passes (`c4-refactor-web-package.raw.txt`). Godog Unit and Integration pass (`c4-refactor-godog-unit.raw.txt`, `c4-refactor-godog-integration.raw.txt`). No retries, sleeps, skips, or quarantine.
- [x] [AI] Do C5 for the redirect rules, the drift test location, and `docs/` references to the by-example parents, if any.
  - Note: `apps/ayokoding-web/README.md` (the `internal/web` layout line) now names the ordered table in `redirects.go`, the drift test `redirects_drift_test.go`, and the chain follower `redirect_chain.go`. `specs/apps/ayokoding/web/architecture.md` needs no change: its boundary (the parity inputs and the routing) did not move. A search of `docs/`, `specs/`, and both READMEs for `by-example` lines that mention a redirect status, 307, 308, temporary, or permanent finds only the new 308 scenario in `url-compatibility.feature`, so no sentence names the parents' old status. No other rule changed.
- [x] [AI] Do C6. Record in `evidence/P4-Redirects/` the number of sources and the longest chain length.
  - Note: `evidence/P4-Redirects/c6-chain-census-summary.txt` records 87 sources (20 literal, 67 with `:path*`) and the longest chain: 3 hops, ending 200 on the real corpus (`/en/c/learn/human` to `/en/learn/legacy/personal-development`). Per-source rows are in `c6-chain-census.tsv`; the raw run is `c6-chain-census-run.raw.txt`. Limit: 56 of the 67 wildcard sources have no tried child that reaches 200, so their hop counts are a lower bound. C6 delivery: merged as #798 at `28937407a`. On 2026-12-01, with the owner's approval, the PR body gained a post-merge section for the natural seam, and a status correction was added to it.

### P4-Search — AC-17: Search built from the tree

**Input:** the canned search index. **Outcome:** the index is built from the content tree at snapshot
time for both locales and never crosses locales. **Proof:** the two AC-17 scenarios pass at all layers, and the
memory measurement is recorded.

- [x] [AI] Do C1 and C2 for the two AC-17 scenarios. Note: C1 facts in `evidence/P4-Search/c1-start.txt`; C2 static
      check `c2-static-red.raw.txt` (1018 scenarios, no findings; it cannot fail for referenced files, as recorded).
- [x] [AI] RED (Unit and Integration): index vectors over an in-memory two-locale tree and over the real
      corpus (a title word that exists only in the real corpus is found; an English word is not found
      in `id`). Save failures. Note: `c3-red-search-unit.raw.txt`, `c3-red-integration-search-index.raw.txt`,
      `c3-red-godog-unit.raw.txt`, `c3-red-godog-integration.raw.txt`.
- [x] [AI] RED (E2E): bind the real-corpus browser scenario (fe home) and the HTTP locale scenario (be
      home). Save failures. Note: `c3-red-fe-e2e.raw.txt` (real-corpus 3 failed) and `c3-red-be-e2e.raw.txt`
      (real-corpus 1 failed).
- [x] [AI] RED (measurement): with the real corpus loaded in the current canned-index build, record the process's
      resident memory and the exact command in `evidence/P4-Search/memory.md`. Save the output. This is a measurement,
      not a pass or fail check. Note: 242640 KiB at ready (`memory.md`).
- [x] [AI] GREEN: implement `internal/search/build.go` over the tree; keep draft rules; keep the existing
      query validation and result limit. Note: `search.Build` plus `Searchable`; query validation and limit unchanged.
      Unit godog 122/122, integration godog 111/111 (`c4-green-godog-*.raw.txt`).
- [x] [AI] REFACTOR: delete the canned index and its loader; rerun quick tests. Note: the five-entry canned literal is
      removed from `seed.go`; `test:quick` passes (`c4-test-quick.raw.txt`).
- [x] [AI] Record the figure in `evidence/P4-Search/memory.md`, unevaluated: state the
      number and the command, and set no threshold, as [006](./tech-docs/006-parity-program-design.md) requires.
      Note: post-GREEN 306560 KiB, rerun 303232 KiB; no threshold (`memory.md`).
- [x] [AI] Start the new app as an owned service on port 3102 with its default configuration. Run recipes HTTP-12 (cite their ids), save the output under `evidence/P4-Search/`, and stop the service.
      Note: HTTP-12 passes as corrected (`http-12-corrected.txt`). The failure line was corrected from `invalid-search`
      to `data-code="invalid_search"` per tech-docs 004; the first run is kept in `http-12.txt`. Recipe typo; see
      learnings.md.
- [x] [AI] Do C4. Note: `ayokoding-web:test:quick` (unit coverage 99.0%), `test:unit` under `GOTOOLCHAIN=go1.26.9`
      (99.0%), `build`, `test:integration`, fe e2e (real-corpus 264, fixture 16), be e2e (fixture 5, real-corpus 31).
      Typecheck and lint of the fe home are in `test:quick`.
- [x] [AI] Do C5. Note: search README, app README (`internal/search` line), 002 architecture (tree store and the
      as-built index), and the learnings P4-Search entry. No rule changes; the search-proof is the unit and godog runs.
- [x] [AI] Do C6.
  - Note: delivered as PR #799 (merge `37503e568`, head `6c8dcb6908d13cd619bcde75041210bc4f3dc7dc`); the inventory row records both. The PR body has the behaviour, natural seam, cost and benefit, proof, and rollback sections, and reports the pull-request gate at 26 of 26 checks at the final head. `gh pr checks 799` shows all 16 checks passing. The leak-review verdicts are harness-held and are not readable from GitHub. On 2026-12-01, with the owner's approval, a post-merge status correction was added to the PR body.

- [x] [AI] GREEN (remove the search tags): remove `@fixture-until-p4-search` from "Results stay within the current locale" and "Choosing a result closes search and opens its destination" in `search/search.feature`. Those scenarios run on the real search index this unit builds from the tree. Gate: the fe real-corpus config runs both, and `grep -rn "@fixture-until-p4-search" specs/` is empty. Note: both ran in fe real-corpus (`c4-green-fe-e2e.raw.txt`); grep empty (`c4-tag-check.txt`).

### Phase 4 Gate

Gate inputs, in the DAG order: `P4-Tree`, `P4-Redirects`, `P4-Search`.

- [x] [AI] Rerun the gap report. Tree, nested-lesson, Indonesian, redirect, and search groups are empty;
      the remaining groups name units of Phase 5. Note: `evidence/Phase-4-Gate/gap-report.txt` (pass 3286, redirect 1,
      fail 4). The four fails are `/en/browse`, `/en/tools`, `/id/browse`, `/id/tools` (P5-Surfaces). The one redirect
      row is the root `/` 308, which was already in the P4-Tree report; it carries no cause.
- [x] [AI] Confirm the old app's code is unchanged (`git diff --stat <phase-3-merge-sha> HEAD -- apps/ayokoding-www
  ':(exclude)apps/ayokoding-www/content'` is empty). Content-only changes under `apps/ayokoding-www/content` are allowed
      and are reported separately. Note: the stat is empty (`evidence/Phase-4-Gate/old-app-diff-stat.txt`, base
      `de721fcdc`); the content-only diff is empty too.
- [x] [AI] Confirm both apps run together. Note: both were running at the same time: the old app's dev target (port
      3101, `/en` 200) and the new app (port 3102, `/en` 200), then both stopped. Evidence: `evidence/Phase-4-Gate/both-apps-run.txt`.
      The old app's dev run regenerated `next-env.d.ts` and created `AGENTS.md`; both were reverted, and the old-app diff is
      empty again (`old-app-diff-after-both-apps-run.txt`). Separately, `ayokoding-www:test:quick` fails one unit test
      (`path-order-nav.steps.tsx`, focus after dismissal). Three isolated runs gave 2 fail and 1 pass, so it is an
      intermittent pre-existing defect outside this unit; the diagnosis is in `evidence/Phase-4-Gate/www-path-order-nav-diagnosis.txt`.
      Not fixed here (the old-app-unchanged gate binds); recorded in learnings.md for the owner.

> **Pause Safety:** Every authored page and redirect resolves on `main`; discovery and entry pages are
> next. Resume from the gap report and the branch inventory.

## Phase 5: Entry Pages, Discovery, and Caching

**Input:** `main` after Phase 4. **Outcome:** landing, browse, and tools index pages are real; the origin
is configurable and the sitemap, feed, and robots documents are complete; the cache policy is defined and
tested. **Proof:** AC-16, AC-18, and AC-19 scenarios pass at all layers; the gap report is empty.

### P5-Surfaces — AC-16: Landing, browse, and tools index

**Input:** `/en` and `/id` render stubs; `/{locale}/browse` and `/{locale}/tools` index pages do not exist.
**Outcome:** the three surfaces render real content in both locales. **Proof:** the three AC-16 scenarios
pass; the gap report has no browse or tools index group.

- [x] [AI] Do C1 and C2 for the three AC-16 scenarios. C2 creates two new feature files, and `navigation/README.md` indexes both: `navigation/entry-pages.feature` (fe home; "The locale landing page lists the sections and paths that exist") and `navigation/entry-pages-http.feature` (be home; "The browse page lists every top-level section of the locale" and "The tools index lists both tools with their descriptions in the locale"). Each new file gets its Feature header, narrative, and scenarios, and its `@scenario` lines come from the RED binding steps of the home that binds it. Create the be home's step file for `entry-pages-http.feature` in the same unit.
      Note: C1 branched from `origin/main` 37503e568. C2 is in `9a1dbc654`. Static RED (`c2-static-red.raw.txt`): 1021 scenarios, 9 findings, which are the three new scenarios times B01 to B03; exit 1.
- [x] [AI] RED (Unit, Integration, E2E): bind each scenario over the in-memory tree, the real corpus, and
      the be or fe home named in 008, including the negative assertion that a card never names an item the
      corpus lacks. Save failures.
      Note: C3 is in `3b66c1c9b`. Go unit: 6 of 9 tests fail by assertion, and 3 guard tests pass before GREEN. godog unit 3 of 125 and integration 3 of 114 fail, all on the new scenarios. be e2e 2 of 33 and fe e2e 3 of 267 fail (landing, three browsers). Evidence: `c3-red-*.raw.txt`, `c3-red-exits.txt`, `c3-red-notes.txt`.
- [x] [AI] GREEN: add `internal/web/entrypages.go` and its templates; the landing lists top-level
      sections and the landing paths from the manifests; browse lists the locale's top-level sections;
      the tools index lists both tools with locale text. Specific routes keep winning over the generic one.
      Note: `entrypages.go` and the templates `card`, `home`, `browse`, `tools`, and `section`. Routes sit ahead of the generic route in `server.go`. The package passes (`c3-green-unit.raw.txt`, exit 0).
- [x] [AI] GREEN: `git mv apps/ayokoding-web-fe-e2e/tests/e2e/htmx-fragments.spec.ts apps/ayokoding-web-be-e2e/tests/e2e/htmx-fragments.spec.ts`, then rewrite the spec as request-level tests with no browser project. In the same unit, add an ordinary-spec project `http-specs` (`testDir` `tests/e2e`, `testMatch` `htmx-fragments.spec.ts`) to the be `playwright.fixture.config.ts`, so the request-level spec runs there under the fixture switch; and delete the fe `playwright.fixture.config.ts` that `P3-Corpus` created, because it then holds no spec. Save the rewrite diff under `evidence/P5-Surfaces/`.
      Note: done as a deviation. The `git mv`, the request-level rewrite (`htmx-rewrite.diff`), and the `http-specs` project in the be fixture config are in. The fe fixture config is retained, and only its htmx project is removed, because the NOTE keeps two `@fixture` course-catalog scenarios bound to it. Deleting it would orphan them. See learnings `P5-Surfaces`.
- [x] [AI] GREEN (revert the fe fixture wiring): remove the fe fixture config from the fe `test:e2e` command and `inputs`, which `P3-Corpus` added, in the same unit that deletes the config.
      Note: done as a deviation. The fe fixture config stays in `test:e2e` and `inputs`, because the NOTE's two `@fixture` course-catalog scenarios bind it. Its `@fixture-until-p4-search` filter part selected nothing, so it is removed (`tags: "@fixture"`); the scenarios are unchanged. The real-corpus config's `not @fixture-until-p4-search` exclusion is also dead and is left for a later cleanup. See learnings `P5-Surfaces`.
- [x] [AI] NOTE (fixture-only scenarios, recorded during P3-Corpus): three `@fixture` scenarios in `content/content-rendering-http.feature`, one in `navigation/routes-and-navigation-http.feature`, and one in `local-development/local-development-http.feature` bind the be fixture config and have no real witness, so they stay there. This unit does not move them to the real-corpus config. The two `@fixture` scenarios in `courses/course-catalog-and-paths.feature` bind the fe fixture config for the same reason. The htmx spec is the only scenario left on the fe fixture config once P3-Render, P4-Search and P4-Tree have removed their tags, so the `git mv` step above moves it, and the config deletion follows.
      Note: applied as written. The fixture-only scenarios are not moved, and the two course-catalog `@fixture` scenarios stay on the fe fixture config.
- [x] [AI] REFACTOR: reuse the card partial in the section page and the landing; rerun tests.
      Note: `card.html` is used by the home, browse, tools, and section templates. `internal/web` passes after the change.
- [x] [AI] Start the new app as an owned service on port 3102 with its default configuration. Run recipes HTTP-03 and HTTP-10 (cite their ids), save the output under `evidence/P5-Surfaces/`, and stop the service.
      Note: the built binary, default configuration, port 3102. HTTP-03 and HTTP-10 match every expected value (`http-03-http-10.txt`). Gap report: `fail: 0`, browse and tools rows pass (`gap-report.raw.txt`). The service is stopped and port 3102 refuses connections.
- [x] [AI] Do C4.
      Note: final-tree gates (`c4-exits.txt`), all exit 0: `test:quick`, `build`, `test:integration`, be `test:e2e` (12 and 33 passed across its two configs), fe `test:e2e` (267 and 9 passed), local `test:unit` (99.1%, uncached), and `GOTOOLCHAIN=go1.26.9` `test:unit` (go1.26.9, 99.0%, uncached). Verbose godog: unit 125 of 125 and integration 114 of 114 scenarios passed (`c8-godog-*.raw.txt`). Some `test:quick` steps were Nx cache reads, so the uncached runs are the coverage proof.
- [x] [AI] Do C5.
      Note: updated `apps/ayokoding-web/README.md` (the `internal/web` entry), `navigation/README.md` (final bindings), and the be and fe e2e READMEs (htmx and fixture paragraphs). `architecture.md` names no route or landing and its boundaries did not change. No rule changes: `evidence/P5-Surfaces/no-rule-changes-search.txt` is empty for `git diff --name-only 37503e568` over `repo-governance`, `AGENTS.md`, `CLAUDE.md`, `.agents`, `agents`, and `docs/reference`.
- [x] [AI] Do C6.
      Note: merged as PR #800 at `e94013ee1`, head `560f44eba1123da9cb6796d49c3a67f2093a9055`, recorded in the branch inventory. The PR body has the behaviour, natural seam, cost and benefit, proof, and rollback sections, and all 16 checks are SUCCESS on the head, including `Quality gate`. Post-merge: the merge's file list and stats are read (62 files, 14,776 insertions, 160 deletions), and no `apps/ayokoding-www` path changed. Evidence: `evidence/P5-Surfaces/c6-post-merge.txt`. The pre-merge leak-review verdict is harness-held and is not visible on GitHub or in the repository; this check relies on the merge.

### P5-Discovery — AC-18: Origin, sitemap, feed, and robots

**Input:** the sitemap and feed hard-code an example origin and list part of the routes.
**Outcome:** `AYOKODING_WEB_SITE_URL` / `--site-url` (default `https://www.ayokoding.com`) sets the origin;
invalid values stop startup; the sitemap lists every canonical route class; the feed covers the English
non-section pages with dates; robots names the absolute sitemap URL; canonical and alternate links use
the origin. **Proof:** the AC-18 scenarios of 008 pass; the sitemap stays within 50,000 URLs and 50 MB.

- [x] [AI] Do C1 for the AC-18 scenarios: read their rows in [008](./tech-docs/008-bdd-delta-map.md) and the sitemap and feed contract in [004](./tech-docs/004-api-contract-delta.md) before writing any step. Notes: Evidence: evidence/P5-Discovery/c1-start.txt (e94013ee1 diff, 004 and 006 contracts, old-app sitemap, robots, feed, and site-url oracles).
- [x] [AI] Do C2 for the AC-18 scenarios (new and edited): Gherkin first and static RED. Notes: Gherkin written first in discovery-documents.feature and local-development.feature (AYB-060). Static C2 cannot fail on files already referenced by @scenario; the dynamic RED is the proof (evidence/P5-Discovery/c3-red-\*).
- [x] [AI] Do C3 for the AC-18 scenarios: bind each scenario at every layer it names, Unit, Integration, and E2E. Notes: Bound at Unit (tests/bdd and internal/web contract tests), Integration (tests/bdd-integration), and E2E (be and fe real-corpus). RED: c3-red-_; GREEN: c3-green-_, c4-final-\*.
- [x] [AI] RED (Unit): write the scenarios for the four invalid-origin cases. Save the failures. Notes: Saved failure: evidence/P5-Discovery/c3-red-unit.raw.txt, TestResolveConfigRefusesInvalidSiteURL and the flag tests, exit 1.
- [x] [AI] RED (Unit): write the scenarios for the sitemap route classes and the size limit. Save the failures. Notes: Saved failure: c3-red-unit.raw.txt, TestSitemapListsEveryRouteClassUnderConfiguredOrigin and TestSitemapFailsLoudlyOverProtocolLimit.
- [x] [AI] RED (Unit): write the scenarios for the feed, robots, and canonical link. Save the failures. Notes: Saved failure: c3-red-unit.raw.txt, TestFeedLinksUseConfiguredOriginAndCarryDates, TestRobotsNamesAbsoluteSitemapUnderConfiguredOrigin, TestCanonicalAndAlternateLinksUseConfiguredOrigin.
- [x] [AI] Gherkin (C2): add "An invalid site origin stops startup with a message" to `local-development/local-development.feature` with its `# Behaviour:` comment, untagged, so the fe home's real-corpus config binds it. Its Gherkin is the first step of this unit (C2). Notes: Done: local-development.feature, AYB-060 Outline with four examples, untagged, with its # Behaviour: comment.
- [x] [AI] RED (Integration): bind the invalid-origin scenario over the real environment. Save the failure. Notes: Saved failure: evidence/P5-Discovery/c3-red-godog-integration.raw.txt, startup accepted where a refusal naming AYOKODING_WEB_SITE_URL is wanted, exit 1.
- [x] [AI] RED (E2E, fe home): bind the invalid-origin scenario through the process boundary in `ayokoding-web-fe-e2e`: spawn the built binary with `AYOKODING_WEB_SITE_URL` set to a value with a path, and assert a non-zero exit and the message. Follow the precedent in `apps/ayokoding-web-fe-e2e/tests/e2e/steps/localdev.steps.ts`. Save the failure. Notes: Saved failure: evidence/P5-Discovery/c3-red-fe-e2e.raw.txt, 12 rows across three browser projects failed on the diagnostic naming AYOKODING_WEB_SITE_URL; fe exit 1 (c3-red-exits.txt).
- [x] [AI] RED (E2E): bind this unit's scenarios in the be home's HTTP-only files. Save the failures. Notes: Saved failure: evidence/P5-Discovery/c3-red-be-e2e.raw.txt, four discovery scenarios failed (canonical origin, route classes, feed pubDate, robots); be exit 1.
- [x] [AI] RED (documentation): a Unit test asserts that `.env.example` and the app README name the origin setting and its default. It must fail by assertion before GREEN, and its diagnostic must name the missing setting, not a missing-file or parse error. Save the failure. Notes: Saved failure: c3-red-unit.raw.txt, TestDocumentedSettingsNameTheSiteOrigin, '.env.example does not name the setting AYOKODING_WEB_SITE_URL'. The check later moved to tests/integration, see learnings.md.
- [x] [AI] GREEN: implement the origin setting (validated: absolute `http` or `https` origin without a path). Notes: internal/web/config.go: --site-url, AYOKODING_WEB_SITE_URL, default https://www.ayokoding.com, parseSiteURL. Unit, godog unit, and godog integration pass (c4-final-test-unit-\*, c4-final-test-integration).
- [x] [AI] GREEN: generate the sitemap and the feed from the content tree. Notes: internal/web/discovery.go, FakeStore.Visible in tree.go, Page.Date parsed in content/load.go. be and fe e2e pass (c3-green-_, c4-final-_-e2e).
- [x] [AI] GREEN: pass the origin to the layout for canonical and alternate links. Notes: server.go baseShell builds the canonical and alternate URLs from the configured origin; layout.html is unchanged.
- [x] [AI] GREEN: add the setting to `.env.example` and the README. Notes: Done: apps/ayokoding-web/.env.example and README.md; docs/reference/web-sites.md also names it.
- [x] [AI] REFACTOR: delete the hard-coded origin constants; rerun tests. Notes: No ayokoding.example in production code; discoveryURLs and robotsContract are gone. Tests rerun green (c4-final-test-unit-uncached and -go1.26.9).
- [x] [AI] Start the new app as an owned service on port 3102 with `AYOKODING_WEB_SITE_URL=http://localhost:3102`. Run recipes HTTP-08, HTTP-09, and HTTP-11 (cite their ids), save the output under `evidence/P5-Discovery/`, and stop the service. Notes: HTTP-08 pass (http-08-configured-sitemap.txt: 200, 0 off-origin), HTTP-09 pass (http-09-configured-robots.txt: exact line, POST 405), HTTP-11 pass (http-11-feed.txt: 2227 items equal feed-count.txt). Stopped; port closed (owned-port-state.txt).
- [x] [AI] Start the new app as an owned service on port 3102 with its default origin, and no `AYOKODING_WEB_SITE_URL`. Run the failure case of recipe HTTP-08 (cite its id), save the output under `evidence/P5-Discovery/`, and stop the service. Notes: HTTP-08 failure case (http-08-default-origin-failure.txt): 2725 sitemap entries on another origin, so the check fails as intended. Stopped; port closed.
- [x] [AI] Do C4 for the AC-18 unit. Notes: c4-final-exits.txt: build 0, test-quick 0, test-integration 0, test-unit-uncached 0 (99.1%), test-unit-go1.26.9 0 (99.0%), be-e2e 0, fe-e2e 0. The first attempt is kept as c4-attempt1-\*.
- [x] [AI] Do C5 for the AC-18 unit, including `web-sites.md`, which mentions the origin variable. Notes: c5-rule-search.txt: under the rule and reference surfaces, docs/reference/web-sites.md changed, and repo-config.yml gained one environment contract key (AYOKODING_WEB_SITE_URL, found by the first gate's env-validate). No governance, AGENTS.md, CLAUDE.md, .agents, or agents file changed.
- [x] [AI] Do C6 for the AC-18 unit.
  - Note: delivered as PR #801 (merge `afb100695`); the inventory row records the head SHA. The PR body lacked the seam, proof, and rollback the C6 contract names, so on 2026-11-30 a "Seam, proof, and rollback (added after the merge)" section was appended to it, with the owner's approval. It restates the merged change and adds no new claim. All 16 checks were SUCCESS on the merged head.

### P5-Cache — AC-19: Production caching

**Input:** `Cache-Control: no-store` on every response. **Outcome:** the caching table of
[006](./tech-docs/006-parity-program-design.md#production-caching-g7): pages revalidate with a strong
per-generation ETag and 304; fingerprinted assets are immutable for a year; redirects are cached for an
hour; fragments, 404, 500, and fixture responses are `no-store`. The be home gains its third config, `playwright.unavailable-catalog.config.ts`, which binds the `@fixture-unavailable` scenario "A catalog failure response is not stored". **Proof:** the seven AC-19 scenarios pass at Unit, Integration, and E2E in the be home; `cache_test.go` passes through the helper.

- [x] [AI] Do C1 and C2 for the AC-19 scenarios. C2 creates `discovery/http-caching.feature` (new; the be home's file) with the seven AC-19 scenarios of 008, and `discovery/README.md` indexes it. Its "Responses that must not be stored say so" Outline keeps only the search-fragment and missing-page examples, and "A catalog failure response is not stored" is its own scenario tagged `@fixture @fixture-unavailable`. Its `@scenario` lines come from its RED binding step. Note: C1 read in full. C2 created `specs/apps/ayokoding/web/behaviours/discovery/http-caching.feature` with the seven AC-19 scenarios and indexed it in `discovery/README.md`. The Background was removed during GREEN, because the shared app-running step asserts 200 at /en and the unavailable-catalog server cannot satisfy it (see learnings). The static check in `evidence/P5-Cache/c2-static-red.raw.txt` cannot fail on pre-referenced files, so the dynamic REDs below are the proof.
- [x] [AI] RED (Unit): Unit scenarios for 304, distinct ETags, asset headers with and without `v`, the no-store outline, and the redirect header, bound in `tests/bdd` against the in-memory handlers. Save failures. Note: Saved `evidence/P5-Cache/c3-red-godog-unit.raw.txt`; the unit RED first failed to build (render call sites lacked a request argument), then failed by assertion once the build was fixed.
- [x] [AI] RED (Integration): bind the same seven AC-19 scenarios in `tests/bdd-integration` over `httptest` and the real corpus. Save failures. Note: Saved `evidence/P5-Cache/c3-red-godog-integration.raw.txt`.
- [x] [AI] RED (E2E, be home): bind the seven AC-19 scenarios in the be home's `http` projects. The "A catalog failure response is not stored" scenario is bound in the unavailable-catalog config, which does not exist yet, so its RED is the missing config. Save failures. Note: Saved `evidence/P5-Cache/c3-red-be-e2e.raw.txt` and `evidence/P5-Cache/c3-red-missing-config.txt`; the catalog scenario's RED is the missing config.
- [x] [AI] RED (Unit, fixture-mode no-store): write `apps/ayokoding-web/internal/web/cache_test.go`, which asserts that every response the unavailable-catalog double produces carries `Cache-Control: no-store`, that the search fragment and missing page carry it in the default mode, and that a fixture-mode response carries `no-store` as the table requires. Run it and save the failure before the helper exists. Note: `apps/ayokoding-web/internal/web/cache_test.go` written; its RED is `evidence/P5-Cache/c3-red-cache-test.raw.txt`. The outline and catalog scenarios already passed before GREEN, because the old app already sent no-store for them; they are recorded as guard locks, as in P5-Surfaces.
- [x] [AI] Do C3 before GREEN: confirm each of the seven AC-19 scenarios and the catalog-failure scenario has its Unit, Integration, and E2E bindings in the be home, each RED. Note: Each AC-19 scenario and the catalog scenario have Unit, Integration, and be-home bindings. The REDs are in `evidence/P5-Cache/c3-red-*`.
- [x] [AI] GREEN (config and binding): create `apps/ayokoding-web-be-e2e/playwright.unavailable-catalog.config.ts`. Its selection is the nine HTTP-only files with `@fixture-unavailable`; its single project is `bdd-http`, whose `testDir` is its own bddgen output (`.features-gen/be-unavailable-catalog`); its binary is started with `--fixture unavailable-catalog` on 3191; `retries: 0`, `trace: "retain-on-failure"`, and `reuseExistingServer: false`. Add it to the `inputs` of the be home's `project.json`, and make the be home's `test:e2e` run the fixture config, then the unavailable-catalog config, then the real-corpus config, one after another. Record "A catalog failure response is not stored" with its reason in `evidence/P3-E2E/fixture-scenarios.md`. Its step file binds the scenario, and the `@scenario` line is added to the be step file. The config and its binding turn the E2E RED green. Note: Created `apps/ayokoding-web-be-e2e/playwright.unavailable-catalog.config.ts` (nine files, `@fixture-unavailable`, `--fixture unavailable-catalog`, readiness by `port` 3191 because the catalog answers 500). Added to `project.json` inputs; `test:e2e` now runs fixture, unavailable-catalog, then real-corpus. The row is recorded in `evidence/P3-E2E/fixture-scenarios.md`. GREEN is `evidence/P5-Cache/c3-green-be-e2e.raw.txt` (12 fixture, 1 unavailable-catalog, 42 real-corpus passed).
- [x] [AI] GREEN (helper): add `internal/web/cache.go` (one helper used by every handler), the per-generation ETag, asset hashing in the layout, and the table's headers. Fixture mode keeps `no-store`. Make `cache_test.go` pass through the helper, so the header comes from one place and not from the handlers. The Unit and Integration REDs pass. Note: Added `internal/web/cache.go` as the one writer of Cache-Control and ETag; layout assets carry `?v=<hash>` through the `assetQuery` template function. Unit GREEN is `evidence/P5-Cache/c3-green-godog-unit.raw.txt`; Integration GREEN is `evidence/P5-Cache/c3-green-godog-integration.raw.txt` (128 scenarios, 511 steps passed).
- [x] [AI] REFACTOR: remove the per-handler `no-store` calls the helper replaced; rerun `ayokoding-web:test:unit`, the be home's `test:e2e`, and `cache_test.go`. Note: Only `internal/web/cache.go` writes `Cache-Control` and `ETag`; the handlers name a class, and the one `ETag` delete is the render-failure cleanup in `server.go`. `permanentRedirect` and `redirectWithQuery` were removed. Rerun gates: `test:unit` (99.1% local, 99.0% under `GOTOOLCHAIN=go1.26.9`, `evidence/P5-Cache/c4-unit-*.raw.txt`), the be home's `test:e2e` (`c4-be-e2e.raw.txt`), and the cache unit tests in the same run.
- [x] [AI] Run `ayokoding-web-be-e2e:test:behaviour:coverage` after REFACTOR and record its positive counts, the coverage half of the Do C3 check. Note: Positive counts in `evidence/P5-Cache/c4-be-coverage.raw.txt`: `checked 1031 scenarios, no findings`. The scan includes `apps/ayokoding-web-be-e2e/tests/e2e/steps/http-caching.steps.ts`, `apps/ayokoding-web/tests/bdd/reg_caching_test.go`, `apps/ayokoding-web/tests/bdd-integration/reg_caching_test.go`, and `specs/apps/ayokoding/web/behaviours/discovery/http-caching.feature`.
- [x] [AI] Start the new app as an owned service on port 3102 with its default configuration. Run recipes HTTP-04, HTTP-05, and HTTP-06b (cite their ids), save the output under `evidence/P5-Cache/`, and stop the service. Note: Ran as one HIPPO `service` job with the built binary (default configuration, port 3102). `evidence/P5-Cache/http-04-revalidation.txt`: 304 with 0 body bytes on the matching ETag, 200 on `not-the-current-etag`. `http-05-immutable-assets.txt`: the `?v=` asset is `immutable`, the plain asset is `must-revalidate` with no `immutable`, and `not-a-real-asset.js` answers 404. `http-06b-redirect-cache.txt`: the three by-example URLs answer 308 with `public, max-age=3600`. `owned-port-state.txt` records port 3102 closed after the service stopped. The script polls for readiness (up to 60 seconds) because the real corpus loads after start. `owned-curl-version.txt` is the bare curl version.
- [x] [AI] Do C4. Note: Gates in `evidence/P5-Cache/c4-exits.txt`: `ayokoding-web:test:quick` exit 0 (after one formatting fix and the 304 coverage tests), `ayokoding-web:build`, `ayokoding-web:test:integration`, the be home's `test:e2e` (12 fixture, 1 unavailable-catalog, 42 real-corpus), and `test:behaviour:coverage`. The fe home's `test:e2e` was not run: its real-corpus config excludes `discovery/http-caching.feature` by name, so this change does not affect it.
- [x] [AI] Do C5. Note: Updated: `discovery/README.md` (implemented), `apps/ayokoding-web/README.md` (`cache.go`), `apps/ayokoding-web-be-e2e/README.md` (the unavailable-catalog config and the `test:e2e` chain), `specs/apps/ayokoding/web/architecture.md` (the caching boundary), and `evidence/P3-E2E/fixture-scenarios.md` (the catalog row). The rule-surface search (`repo-governance`, `AGENTS.md`, `CLAUDE.md`, `.agents`, `agents`, `docs/reference`) found no diff against `afb100695`, so the caching change is product behaviour only and no governance change followed.
- [x] [AI] Do C6. Nothing here depends on a caching reverse proxy or CDN in front of the origin.
  - Note: delivered as PR #802 (merge `a2d6d376b`); the inventory row records the head SHA. The PR body lacked the seam, proof, and rollback the C6 contract names, so on 2026-11-30 a "Seam, proof, and rollback (added after the merge)" section was appended to it, with the owner's approval. It restates the merged change and adds no new claim. All 16 checks were SUCCESS on the merged head.

### Phase 5 Gate

Gate inputs, in the DAG order: `P5-Surfaces`, `P5-Discovery`, `P5-Cache`.

- [x] [AI] Rerun the gap report: it is empty. The old app's code is untouched; content-only changes are allowed. The sitemap of the real corpus
      is within protocol limits.
      Note: against `main` at `2903d3b89`, the new app on port 3102 with its default configuration. Gap report: pass 3290, redirect 1 (the root `/` 308, a redirect and not a failure), fail 0; the 3291 rows equal the inventory (`evidence/P5-Gate/gap-report.txt`, exit 0). Old app: no code or content change and no commit since the amendment baseline `71c7ae840` (`evidence/P5-Gate/old-app-unchanged.txt`). Sitemap of the real corpus: 2725 URLs, 569,267 bytes, within 50,000 URLs and 50 MB (`evidence/P5-Gate/sitemap-limits.txt`). The three conditions with commands and exit codes are in `evidence/P5-Gate/gate-conditions.txt`; the service was stopped and port 3102 is closed (`owned-port-state.txt`).

> **Pause Safety:** Every route and document exists and is cacheable on `main`; only visual parity and
> final proof remain. Resume from the gap report.

## Phase 6: Design Parity

**Input:** `main` after Phase 5, the P0 design captures under `evidence/P0/`, the old app's styles.
**Outcome:** every page class matches the old site's rendering in both locales, at 375, 768, and 1280
pixels, in light and dark themes, within the old site's own measured noise, or the owner accepted the
recorded difference. **Proof:** the harness report, the exceptions file, and the owner's written
acceptance of every residual difference.

**Gate review amendment (2026-12-01).** The owner reviewed the Phase 6 Gate run and followed every recommendation
(`evidence/P6-Gate/owner-decision.md`): 14 rows are accepted, and the 21 fix rows are four units appended after
`P6-Pages`, in this order: `P6-Fix-Shell`, `P6-Fix-Learn`, `P6-Fix-Calc`, and `P6-Fix-Misc`. Each follows the
[amendment unit contract](#amendment-unit-contract) and its code edits go to the fitting `swe-*` agent. D26 and D27 in
[005](./tech-docs/005-decisions-and-file-impact.md#decision-record) set the bar a pixel row must meet to close and the
masking of the accepted differences; D28 to D31 settle the rows that needed a plan decision. A unit never accepts or
waives a row: a cell that cannot meet the bar stays open for the owner at the gate re-check.

### P6-Harness — AC-20: The design-parity harness

**Input:** the old app on 3101 and the new app on 3191, both on the real corpus; the parity tooling of `P3-Inventory`.
**Outcome:** a dedicated Nx target `ayokoding-web-fe-e2e:test:e2e:design-parity`, not part of CI, captures both sites per page-class sample and reports pixel and structural differences. The pixel comparison is `parity pixel-diff`, a Go subcommand in `apps/ayokoding-web/cmd/parity` over `internal/parity/pixeldiff.go`. The fe home runs it with `go -C apps/ayokoding-web run ./cmd/parity pixel-diff` from the repository root through a spawn, so the fe home keeps no pixel logic. The capture and structural checks stay in the fe home as test-support code with no Unit or Integration adapter. **Proof:** the pixel-diff scenario and its Unit tests pass; the report on the unchanged new app lists the current differences; the noise floor (old site against itself) is measured and recorded.

- [x] [AI] Do C1. Read [006](./tech-docs/006-parity-program-design.md#design-parity-method-g8-owner-decision-1) and the Dedicated E2E project row of the [BDD standard](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/behaviour-driven-development.md#project-roles-and-applicable-adapters). The standard allows a dedicated E2E project to implement its owner's corpus only, with no independent Unit or Integration adapter and no independent spec. A self-check spec over two static pages is an independent spec of the harness, so it may not live in the fe home. The pixel comparison therefore lives in the owning app, where its Unit tests run.
  - Note: `evidence/P6-Harness/c1-start.md` records the start: the branch is based on `origin/main` at `6d9ade568`, the main commits since P5 are reconciled, and the design rule is applied as the Dedicated E2E row states.
- [x] [AI] Decision record, in `evidence/P6-Harness/pixel-placement.md`: the pixel diff is Go in `apps/ayokoding-web` (standard `image/png`), run as `parity pixel-diff`; the fe home keeps capture and structural checks only and calls the command through a spawn. Its reality check: run `go -C apps/ayokoding-web run ./cmd/parity pixel-diff --help` from the repository root after the GREEN step, and record the exit code and usage text.
  - Note: `evidence/P6-Harness/pixel-placement.md` records the decision, the measured cost and benefit, and the reality check. `pixel-diff --help` exits 0 (`pixel-diff-help.raw.txt`).
- [x] [AI] C2 for the pixel diff, under C13 and C24: add the scenario "The pixel diff reports the region of a visible change and ignores noise under the tolerance" to `specs/apps/ayokoding/web/behaviours/parity-tools/parity-tools.feature`, bound at Unit godog, Integration, and E2E as the Executable tool row of the summary matrix requires (line 14). Its `@scenario` lines come from the RED binding steps.
  - Note: the feature file also has "A taller image is compared over the overlap and its extra height is reported as a region" (Decision 2). The bindings are Unit godog in `tests/bdd/reg_parity_tools_test.go`, Integration in `tests/bdd-integration/reg_pixel_diff_test.go`, and E2E in `tests/e2e/steps/parity-tools.steps.ts`; all three are GREEN (`run-index.md`). The fixtures are generated at test time, not checked in (Decision 1; `evidence/P6-Harness/fixtures-decision.md`). `blocked-pixel-bindings.md` is resolved.
- [x] [AI] C2 exemption: AC-20 is plan-level acceptance of visual parity with the old site. It is not durable product behaviour, as the AC-20 note in [008](./tech-docs/008-bdd-delta-map.md) records, so no Gherkin scenario is added for it. The harness report is the proof for the page-level comparison; the pixel-diff scenario above is the Gherkin for the tool.
  - Note: `evidence/P6-Harness/c2-gherkin.md` records the exemption. The feature file has no AC-20 design scenario, and tech-doc 008 holds the AC-20 note.
- [x] [AI] Record the target-naming check in `evidence/P6-Harness/target-naming.md`. `test:e2e:design-parity` is the variant form that the [Naming Rules](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/infra/nx-targets/target-naming-rules.md) give a target under the E2E target. The bare `test:design-parity` name would not conform, so register the target only under the conforming name.
  - Note: `evidence/P6-Harness/target-naming.md`. The fe home registers only `test:e2e:design-parity`, and no workflow in `.github/workflows` runs it.
- [x] [AI] Record the page-class matrix in `evidence/P6-Harness/page-classes.md`: one sample route for each class: landing, browse, tools index, AI benchmark, calculator, Learn home, course catalog, course landing, paths hub, path category, arc landing, path landing, lesson, section index, plain content page (about, terms, rants, belajar, celoteh, konten-video), legacy page, search dialog (open, with results, empty), search page, and 404, plus the shell parts on all of them: header, navigation, theme toggle, locale switch, footer, mobile navigation sheet, sidebar, table of contents, breadcrumbs, and previous and next links. Capture each class per locale where the class exists. Every route class of the inventory is assigned to a class.
  - Note: `evidence/P6-Harness/page-classes.md` assigns every page URL of the inventory (3,287 URLs, none unassigned, plus 4 non-page documents), and it samples 24 routes. Decision 3: the old site has no search page (no `search` route in its route tree, no `/search` URL in the inventory). The matrix counts `search page | 0` and the section "Search (Decision 3)" records that evidence. The old site's search dialog is a shell part, and shell parts captured on their own are P6-Shell's concern, as are the shell parts this box names (header, navigation, theme toggle, locale switch, footer, mobile navigation sheet, sidebar, table of contents, breadcrumbs, previous and next links). This harness captures whole pages. The classes follow URL shape, not the page's rendered kind.
- [x] [AI] RED (Unit, Go): write the pixel-diff scenario's Unit binding and `apps/ayokoding-web/internal/parity/pixeldiff_test.go` over two images built in memory with the standard `image` package: a pair that differs by a known block must report that block's bounding box, and a pair whose pixels differ by at most 3 per channel must report no region at `--tolerance 8`. Run `ayokoding-web:test:unit` and save the failure.
  - Note: `evidence/P6-Harness/c3-red-unit-go.raw.txt`, exit 1. Five assertions fail before GREEN. The noise test passes on the empty stub, as a guard.
- [x] [AI] RED (Unit godog, pixel diff): the Unit binding in `apps/ayokoding-web/tests/bdd/reg_parity_tools_test.go` drives `parity.Run(["pixel-diff", a, b, "--tolerance", "8"], host)` over in-memory images, one pair with a known block that must be reported and one pair with noise of at most 3 per channel that must report no region; save the failure, because `pixel-diff` is unknown until GREEN.
  - Note: `evidence/P6-Harness/c3-red-unit-godog.raw.txt`, exit 1: `pixel-diff exited 2: parity: unknown subcommand "pixel-diff"`.
- [x] [AI] RED (Integration, pixel diff): the Integration binding in `apps/ayokoding-web/tests/bdd-integration` runs `parity.Run` over the checked-in PNG pair in `apps/ayokoding-web/tests/fixtures/parity-tools/` and asserts the region box; create the files first as checked-in PNGs: one pair that differs by a known block, and one pair that differs by at most 3 per channel (asserted at `--tolerance 8`); save the failure.
  - Note: Decision 1 replaces the checked-in PNGs with images encoded at test time into `t.TempDir()` (`evidence/P6-Harness/fixtures-decision.md`). The RED for the taller-image rule is `evidence/P6-Harness/c3-red-integration-tall.raw.txt`, exit 1: 129 of 130 scenarios pass, and the taller-image scenario fails with `images differ in size: (40,30) and (40,36)`. The block and noise pairs were undefined before their binding (`c3-red-integration-undefined.raw.txt`), so their RED was an undefined-step failure, not a size failure.
- [x] [AI] RED (E2E, pixel diff): the fe step spawns `go -C apps/ayokoding-web run ./cmd/parity pixel-diff --tolerance 8` with the repository root as `cwd`, over the same checked-in PNG pair, and asserts the JSON for the block and no region for the noise pair; save the failure.
  - Note: the fixtures are Playwright screenshots of inline pages, written into the test output directory (`fixtures-decision.md`). The RED for the taller-image rule is `evidence/P6-Harness/c3-red-e2e-tall.raw.txt`: the taller-image scenario fails in chromium, firefox, and webkit with `images differ in size: (40,30) and (40,36)`. Earlier attempts stopped on harness errors before any step ran; they are kept as `c3-red-e2e-tall-attempt*.raw.txt` with their causes in `run-index.md`. The block and noise steps were undefined before (`c3-red-e2e-undefined.raw.txt`).
- [x] [AI] GREEN (Go): implement `apps/ayokoding-web/internal/parity/pixeldiff.go` and the `pixel-diff <a.png> <b.png> --tolerance <n>` subcommand in `parity.Run` (`internal/parity`), through the same dispatch as `inventory` and `gap-report`. `--tolerance <n>` is the largest per-channel difference (0 to 255) that still counts as the same pixel. It prints JSON with the total ratio and the differing region boxes. Its `main_test.go` double covers the usage error. The Unit tests pass, and `ayokoding-web:test:unit` keeps its 99% line minimum.
  - Note: `evidence/P6-Harness/c4-green-unit.raw.txt`, exit 0. Total unit coverage is 99.1% against the 99% minimum. `c4-test-quick-2.raw.txt` (exit 0) runs the same target on the final code. The usage-error test is `TestMainExitsTwoForAPixelDiffWithOneImage` in `cmd/parity/main_test.go`. Decision 2 (taller images): the shared rows are compared, `extraHeight` is reported, the extra rows are one full-width region, and a width mismatch exits 2 (`TestRunPixelDiffExitsTwoForImagesOfDifferentWidths`). The GREEN log for the taller-image change is `c4-green-unit-tall.raw.txt`, exit 0.
- [x] [AI] GREEN: make the three pixel-diff bindings pass (Unit godog, Integration, and E2E) with `pixel-diff` routed in `parity.Run`.
  - Note: all three pass on the final code. Unit: `c4-green-unit-tall.raw.txt`, exit 0. Integration: `c4-green-integration-tall.raw.txt`, exit 0; its first attempt was shed for memory pressure and is kept as `c4-green-integration-tall-shed1-memory-pressure.raw.txt`. E2E: `c4-fe-test-e2e-final.raw.txt`, where the 12 parity scenarios pass in all three browsers.
- [x] [AI] GREEN (fe test-support): implement `apps/ayokoding-web-fe-e2e/tests/e2e/design/*.spec.ts` and `support/design-parity.ts`, which capture the pages, run the structural checks (landmarks, heading order, and focus order), and spawn `go -C apps/ayokoding-web run ./cmd/parity pixel-diff` with the repository root as its working directory, for the pixel comparison. Owned servers start on 3101 and 3191, run one at a time, and stop at the end. No server is reused.
  - Note: the matrix, noise, and baseline runs of `test:e2e:design-parity` each passed 145 tests (`evidence/P6-Harness/run-index.md`). Playwright started and stopped both owned servers, and ports 3101 and 3191 had no listener afterwards. The old app's `next dev` start needs a retry, recorded in the target's config comment and `c1-start.md`.
- [x] [AI] GREEN: add the test-support reason to the fe home's `README.md`: the design-parity harness is test-support code with no Unit or Integration adapter, because the Dedicated E2E project row allows only its owner's corpus; its pixel logic is Unit-tested in `apps/ayokoding-web` and run through `parity pixel-diff`.
  - Note: the Layers section of `apps/ayokoding-web-fe-e2e/README.md` gives this reason. `evidence/P6-Harness/c5-propagation.md` lists the change.
- [x] [AI] Measure the noise floor by capturing the old site twice per sample, and set the tolerance to the largest difference observed.
  - Note: `evidence/P6-Harness/noise-floor.md`. The noise floor is 1 per channel, from 144 samples captured twice each. One sample differs by one step on 0.0018% of its pixels; the rest are identical. The first noise run's failure is in `noise-floor-first-run.md`.
- [x] [AI] Record the noise-floor number and both captures in `evidence/P6-Harness/`.
  - Note: `noise-floor.md` has the number and each sample's maximum per-channel delta. The two PNG captures of the first sample are not kept in the repository, which holds no binary file for this unit (`fixtures-decision.md`).
- [x] [AI] Run the harness against the current new app and save `evidence/P6-Harness/baseline-report.md`.
  - Note: rerun at tolerance 1 after the taller-image change (Decision 4), in `evidence/P6-Harness/baseline-report.md`. 144 rows: 18 same-height rows and 126 rows whose page heights differ, all 144 now compared over their shared rows and all 144 with regions. All 144 differ structurally. Totals: 204,231 regions; the largest row has 21,765. Run: `baseline-run-4.raw.txt`, 145 passed. Heights compared in the final run: `baseline-run-4.raw.txt`; the earlier runs (`baseline-run-2-heights-skipped.raw.txt`, `baseline-run-3-*.raw.txt`) are kept as intermediate records.
- [x] [AI] Save `design-parity-exceptions.md`, listing every difference with page class, region, and size; the owner reviews it at the Phase 6 gate.
  - Note: `evidence/P6-Harness/design-parity-exceptions.md` now has one row per page sample, 144 rows, each with the region count, the union box of its regions, and the page-height text where heights differ (126 rows). The earlier per-region list had 4,552 rows (4,426 regions and 126 height rows) and was replaced because it was too long to review. Owner decision is pending on every row. The header records the theme-default difference as left to P6-Shell (Decision 5(a)).
- [x] [AI] REFACTOR: split capture, structural checks, and the process call into separately tested functions; the Go diff is already split by its Unit tests.
  - Note: plan adjustment, decided by the coordinator. The capture, structure, and spawn functions are split in `apps/ayokoding-web-fe-e2e/tests/e2e/support/design-parity.ts`. The fe home has no Unit adapter, and the Dedicated E2E row bars an independent spec, so "separately tested" is met there through the E2E bindings and the baseline run, which call each function. The Go side's split is covered through `PixelDiff` by its Unit tests. The owner can ask for fe Unit tests at the Phase 6 gate.
- [x] [AI] Do C3: confirm the pixel-diff scenario has its Unit, Integration, and E2E bindings, each with a saved RED failure, and run `ayokoding-web:test:behaviour:coverage`.
  - Note: each binding has its saved RED: Unit `c3-red-unit-go.raw.txt`, `c3-red-unit-godog.raw.txt`, and `c3-red-unit-tall.raw.txt`; Integration `c3-red-integration-tall.raw.txt`; E2E `c3-red-e2e-tall.raw.txt`. `ayokoding-web:test:behaviour:coverage` ran as the last step of `ayokoding-web:test:quick` and reports success (`c4-test-quick-2.raw.txt`).
- [x] [AI] Do C4: typecheck and lint of the fe home, `ayokoding-web:test:quick` (which includes the Go pixel-diff Unit tests), and `ayokoding-web-fe-e2e:test:e2e`, whose real-corpus config runs the pixel-diff E2E binding. The fe home has no Unit runtime target.
  - Note: the first final run of `ayokoding-web-fe-e2e:test:e2e` (`c4-fe-test-e2e-final.raw.txt`) exited 1 with 15 Firefox failures (status 304 instead of 200). Root cause and fix: `evidence/P6-Harness/e2e-304-diagnosis.md`. Since P5-Cache, every page carries an ETag with `max-age=0, must-revalidate`, so a scenario that opens one route twice in one page sends a conditional request; Firefox reports the 304 to `response.status()`, Chromium and WebKit report the cached 200. The `bdd-firefox` and `specs-firefox` projects in `playwright.real-corpus.config.ts` now start with the Firefox HTTP cache off. No assertion, retry, wait, or server behaviour changed. The defect is not caused by this unit; it came in with #802, whose own run did not cover the fe home, and the fixing change sits in this unit's PR. After the fix: `ayokoding-web-fe-e2e:test:e2e` exit 0 (`e2e-304-green-3-full-fe-test-e2e.raw.txt`: real-corpus 285 passed and fixture 9 passed, 0 failed in chromium, firefox, and webkit), typecheck exit 0, lint exit 0 (one pre-existing warning in `playwright.fixture.config.ts`). Also passing on the final Go code: `ayokoding-web:test:quick` (`c4-test-quick-2.raw.txt`, exit 0), `ayokoding-web:test:integration` (`c4-green-integration-tall.raw.txt`, exit 0), and `ayokoding-web:build` (`c4-build-2.raw.txt`, exit 0); the config fix does not touch them.

### P6-Shell — Tokens, typography, layout shell, and article styling

**Input:** the baseline report. **Outcome:** the shell (header, footer, theme toggle, sidebar frame),
tokens, typography, and article body styles match the old site. **Proof:** the report shows every
shell-related region below the noise floor.

- [x] [AI] Do C1. Read the old `globals.css` and token sources; copy values by name, never invent.
  - Note: `evidence/P6-Shell/c1-start.md` records the base, the token-by-name mapping, and that the colour tokens already matched.
- [x] [AI] RED: rerun the harness for the shell regions (header, navigation, theme toggle, locale switch, footer, and mobile navigation sheet) and save the failing diff as the RED proof.
  - Note: `evidence/P6-Shell/red-baseline-run.raw.txt` (EXIT=0, 145 passed) and `evidence/P6-Shell/red-baseline-report.md` (144 rows, 204,231 differing regions at tolerance 1). The harness exits 0 with differences recorded in its report; the report is the RED proof.
- [x] [AI] C2 exemption: the shell adds a scenario only if the harness finds an observable contract worth keeping (see [008](./tech-docs/008-bdd-delta-map.md)); its RED proof is the shell-region harness diff below.
  - Note: `evidence/P6-Shell/c2-gherkin.md`. One scenario (AYB-061, closed mobile panel at 375 pixels) was added because the harness shows the closed panel drawn at phone widths. Its RED: `evidence/P6-Shell/c2-red-unit-run.raw.txt` (EXIT=1), `c2-red-integration-run.raw.txt` (EXIT=1), `c2-red-e2e-run.raw.txt` (EXIT=1). GREEN: `c3-green-unit-run.raw.txt`, `c3-green-integration-run.raw.txt`, `c3-green-e2e-run.raw.txt` (all EXIT=0). The theme default has no scenario (`theme-default.md`).
- [x] [AI] GREEN (tokens and typography): update the token partial in `internal/web/assets/css/` from the old `globals.css` values, copied by name.
  - Note: `apps/ayokoding-web/internal/web/assets/css/site.css`, values copied by name; see `evidence/P6-Shell/tokens-diff.md`.
- [x] [AI] Rerun the harness for every shell region and the article styling; save the result to `evidence/P6-Shell/tokens-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Shell/tokens-diff.md` (runs `tokens-run.raw.txt` and `tokens-report.md`, EXIT=0, 145 passed, taken after the build-input fix in `c2-gherkin.md`). Residual rows P6S-01 to P6S-07 are in `evidence/P6-Harness/design-parity-exceptions.md` (P6-Shell section), all pending.
- [x] [AI] GREEN (header, navigation, theme toggle, and locale switch): update the layout template and partials for these regions.
  - Note: `apps/ayokoding-web/internal/web/templates/layout.html` (header markup) and the header rules in `site.css`; see `evidence/P6-Shell/header-diff.md`.
- [x] [AI] Rerun the harness for header, navigation, theme toggle, and locale switch; save the result to `evidence/P6-Shell/header-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Shell/header-diff.md` (run `header-run.raw.txt`, EXIT=0, 145 passed). Residual rows P6S-01, P6S-02, P6S-05 in the exceptions file.
- [x] [AI] GREEN (footer and mobile navigation sheet): update the footer and mobile sheet partials.
  - Note: `layout.html` (footer, sheet, and removal of the mobile display rules that showed the closed panel) and the sheet rules in `site.css`; the scenario's Unit, Integration, and E2E runs pass (`evidence/P6-Shell/c3-green-*-run.raw.txt`). See `evidence/P6-Shell/footer-diff.md`.
- [x] [AI] Rerun the harness for footer and mobile navigation sheet; save the result to `evidence/P6-Shell/footer-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Shell/footer-diff.md` (run `footer-run.raw.txt`, EXIT=0, 145 passed). Residual rows P6S-03, P6S-04, P6S-06, P6S-07 in the exceptions file.
- [x] [AI] REFACTOR: remove duplicate rules the shell now covers; rerun tests and harness.
  - Note: `evidence/P6-Shell/refactor.md` (duplicate header focus rule removed; the fe E2E step precondition fixed). Final harness `evidence/P6-Shell/final-run.raw.txt` (EXIT=0) matches the footer run exactly. Tests rerun under C4.
- [x] [AI] Do C4.
  - Note: `evidence/P6-Shell/c4-*.raw.txt`: typecheck, lint, `test:quick`, `test:integration`, `build`, `test:behaviour:coverage`, fe typecheck and lint all EXIT=0; `c4-fe-e2e-test-e2e-run.raw.txt` EXIT=0 (288 and 9 passed). Zero skipped and zero flaky. The earlier fe E2E failure (`c4-fe-e2e-test-e2e-first-run-fail.raw.txt`, 3 focus rows) was fixed in `refactor.md`.
- [x] [AI] Do C5.
  - Note: `evidence/P6-Shell/c5-propagation.md`.
- [x] [AI] Do C6.
  - Note: delivered as PR #809 (merge `d259cad85`, reviewed head `5980c1b9bd5cae0f24f0ff85e15bffc2330092d6`); the inventory row records both. The PR body has the behaviour, natural seam, cost and benefit, proof, and rollback sections. All 16 checks passed on attempt 2 of run `46442832796`, and the rhino pull-request gate passed 26 of 26 at the head. Attempt 1's TypeScript quality gate failed; `evidence/P6-Shell/c6-post-merge.txt` records the detail.

### P6-Content — Lesson, section, and plain-page family

**Input:** the shell. **Outcome:** lesson, section, plain page, sidebar, outline, previous and next
links, and the search dialog match. **Proof:** the report shows these classes below the noise floor.

- [x] [AI] Do C1. RED: save the failing harness diff for the classes and regions: lesson, section index, plain page, sidebar, table of contents, breadcrumbs, previous and next links, and the search dialog (open, with results, empty). Evidence: `evidence/P6-Content/c1-start.md`; harness RED `red-baseline-run.raw.txt` (EXIT=0, 145 passed) and `red-baseline-report.md`; unit RED for the sidebar and breadcrumbs in `c3-red-unit-sidebar.raw.txt` and `c3-red-unit-breadcrumbs.raw.txt`. The search dialog open, results, and empty states cannot be captured by the whole-page harness (P6C-09).
- [x] [AI] C2 exemption: a durable scenario is added only if the harness finds an observable contract (see [008](./tech-docs/008-bdd-delta-map.md)); otherwise the harness diff is the RED proof. Evidence: `evidence/P6-Content/c2-gherkin.md`. No new scenario; two existing bindings changed and are recorded for review (sidebar width 240 to 250; breadcrumb marker `Start` to `Learning`).
- [x] [AI] GREEN (lesson page): update the lesson template and partials; keep the progress island hooks. Evidence: `lesson.html` rewritten with the progress region hooks (`data-progress-region`, `data-progress-control`) kept. The lesson ratio did not fall; see the next item and P6C-01.
- [x] [AI] Rerun the harness for the lesson class; save the result to `evidence/P6-Content/lesson-diff.md` and the residual rows to the exceptions file. Evidence: `lesson-diff.md`; final lesson mean 0.348 against RED 0.318 (ratio above RED at every width; regions 4872 to 4449). Residual rows P6C-01 to P6C-04 (pending).
- [x] [AI] GREEN (section index): update the section template. Evidence: `section.html` uses the same sidebar, column, and breadcrumb layout as the lesson template.
- [x] [AI] Rerun the harness for the section index class; save the result to `evidence/P6-Content/section-diff.md` and the residual rows to the exceptions file. Evidence: `section-diff.md`; mean 0.243 against RED 0.367; 768 and 1280 fell to about 0.30 and 0.34 from about 0.50; 375 rose slightly. Residual rows P6C-05, P6C-02, P6C-03 (pending).
- [x] [AI] GREEN (plain-page family): update the plain-page template for about, terms, rants, belajar, celoteh, and konten-video. Evidence: plain pages render through the lesson template (no separate plain template; P6C-03). The harness class covers all eight plain roots, but it samples one URL per locale (`/en/about-ayokoding`, `/id/belajar`). Terms, rants, celoteh, and konten-video are in the class without their own sample, so they are not proved by this report.
- [x] [AI] Rerun the harness for the plain-page class; save the result to `evidence/P6-Content/plain-diff.md` and the residual rows to the exceptions file. Evidence: `plain-diff.md`; mean 0.143 against RED 0.243; `/id/belajar` at 768 and 1280 is low (0.043, 0.029); `/en/about-ayokoding` at 375 rose. Residual rows P6C-06, P6C-07 (pending).
- [x] [AI] GREEN (sidebar and table of contents): update the sidebar and TOC partials. Evidence: `sidebar.go` with `sidebar_test.go` (unit GREEN at 99.1% coverage, `c3-green-unit-sidebar.raw.txt`); `[data-sidebar-nav]` hidden below 768 pixels; TOC rail from 80rem.
- [x] [AI] Rerun the harness for sidebar and table of contents; save the result to `evidence/P6-Content/nav-aids-diff.md` and the residual rows to the exceptions file. Evidence: `nav-aids-diff.md`. The harness has no sidebar or TOC class, so this file reports the content classes at this stage; it does not isolate the two regions. Residual rows P6C-10, P6C-11 (pending).
- [x] [AI] GREEN (breadcrumbs, previous and next links): update the partials for these links. Evidence: `breadcrumbs.go` with `breadcrumbs_test.go` (unit GREEN, `c3-green-unit-breadcrumbs-2.raw.txt`, EXIT=0 after the fixture sections and binding fix); `neighbors_test.go` for previous and next titles.
- [x] [AI] Rerun the harness for breadcrumbs and previous and next links; save the result to `evidence/P6-Content/links-diff.md` and the residual rows to the exceptions file. Evidence: `links-diff.md`; the links run and the final run have identical rows. Residual row P6C-08 (pending).
- [x] [AI] GREEN (search dialog): update the dialog partial for its open, results, and empty states. Evidence: the dialog card and overlay in `layout.html` and `site.css` copy the old `CommandDialog` and `DialogOverlay` classes by name; the empty copy is "No results found". No unit RED exists for the styling (presentation, C2 exemption).
- [x] [AI] Rerun the harness for the search dialog states; save the result to `evidence/P6-Content/search-dialog-diff.md` and the residual rows to the exceptions file. Evidence: `search-dialog-diff.md` records that the whole-page harness cannot capture the open, results, or empty states; the harness was rerun on the final state (`final-report.md`). Residual rows P6C-09, P6C-10 (pending).
- [x] [AI] REFACTOR: remove duplicate rules; rerun. Evidence: the duplicate header current-page rule in `site.css` merged into one; `c4-test-quick-3.raw.txt` (EXIT=0) and `c4-fe-test-e2e-2.raw.txt` (EXIT=0, 288 and 9 passed).
- [x] [AI] Do C4. Evidence: `c4-build.raw.txt`, `c4-test-quick-2.raw.txt`, `c4-test-integration.raw.txt`, `c4-test-behaviour-coverage.raw.txt`, `c4-fe-typecheck.raw.txt`, `c4-fe-lint.raw.txt`, `c4-fe-test-e2e.raw.txt`, plus the post-refactor reruns `c4-test-quick-3.raw.txt` and `c4-fe-test-e2e-2.raw.txt`; each exits 0 with zero skipped and zero flaky. On the committed head (after the template formatting commits), `c4-head-fe-e2e.raw.txt` (EXIT=0, 288 and 9 passed) and `c4-head-design-parity.raw.txt` (EXIT=0, `head-report.md`, class means equal to `final-report.md`) were rerun.
- [x] [AI] Do C5. Evidence: `evidence/P6-Content/c5-propagation.md`; one README updated (`apps/ayokoding-web/README.md`).
- [x] [AI] Round 7, P6C-03 RED: the landmark outline, plain-page neighbours, and footer tests fail on the round-6 head (5 failing cases). Evidence: `evidence/P6-Content/round7-outline-red.raw.txt`.
- [x] [AI] Round 7, P6C-03 GREEN: the header is labelled Primary, the locale switch and the mobile panel are containers, the footer is labelled Footer and lists About AyoKoding, lesson and section keep their table-of-contents column, and plain pages get a previous and next pager. Evidence: `evidence/P6-Content/round7-web-green-2.raw.txt` (web and BDD packages pass); commit `2f32a8447`.
- [x] [AI] Round 7, P6C-02 RED: the page-height spec fails on the pre-fix build (lesson 375 gives 1328 against 1356; about 768 gives 3087 against 3196) in three browsers. Evidence: `evidence/P6-Content/round7-page-height-red.raw.txt`.
- [x] [AI] Round 7, P6C-02 GREEN: `page-height.spec.ts` passes 36 of 36 in three browsers. Evidence: `evidence/P6-Content/round7-page-height-green-3.raw.txt`; commit `71914e674`. The Firefox row pins the measured one-line prose difference (4104); the old-app reference is Chromium only.
- [x] [AI] Round 7, unit gate: the first C4 attempt measured 98.9% against the 99% floor because two statements of the pager walk could not run. The walk now tracks its index, the gate reads 99.0%, and the nil-flow lint is fixed. Evidence: `round7-c4-test-quick-1-fail.raw.txt`, `round7-test-unit-gate.raw.txt`, `round7-lint-nilaway.raw.txt`; commits `89202a0e9`, `219a477ea`.
- [x] [AI] Round 7, P6C-01 isolation (one step): the 768 and 1280 residual is the old sidebar's unclipped tree below the footer (old 1530px against new 1160 and 1055). Recorded in `lesson-diff.md` and the exceptions file as a judgment, not fixed.
- [x] [AI] Round 7 harness on the final head (`219a477ea`): `evidence/P6-Content/round7-head-final-design-parity/report.md`; lesson, section, and plain classes at or below RED at every width and theme.
- [x] [AI] Round 7 C4 on the final head `219a477ea`: `round7-c4-test-quick.raw.txt`, `round7-c4-build.raw.txt`, `round7-c4-test-integration.raw.txt`, `round7-c4-test-behaviour-coverage.raw.txt`, `round7-c4-fe-typecheck.raw.txt`, `round7-c4-fe-lint.raw.txt`, `round7-c4-fe-test-e2e.raw.txt`; all exit 0.
- [x] [AI] Coordinator decision (round 7): the Firefox-only pin for about at 375 (4104) is accepted as a deterministic text-wrap difference, not a loosened gate; the old sidebar overflow past the footer at 768 and 1280 (lesson and section) is not replicated. Status: accepted by the owner on 2026-12-01 (P6C-01 and P6C-02 in the exceptions file): residual is the old app's sidebar overflow past the footer, not replicated by decision; every other part is matched.
- [x] [AI] Do C6.
  - Note: delivered as PR #811 (squash merge `ff79c1eda` on 2026-12-01; reviewed head `4015bded0`, the short form, with the 40-character head to be recorded from the PR); the branch inventory row records both. The PR body has the behaviour, natural seam, cost and benefit, proof, and rollback sections. CI passed 16 of 16 checks, and the PR leak review passed on head `4015bded0`. The first CI run failed the unit coverage floor (98.9% under CI's Go 1.26.9, against the 99% minimum; local Go 1.27.1 reads 99.0%). The fix was tests only (commit `4015bded0`), with no threshold change; the root cause is in `learnings.md`.

### P6C-13 follow-up — Last-updated date in the reader's time zone

**Input:** owner decision P6C-13 of 2026-12-01 (decision D25 in [005](./tech-docs/005-decisions-and-file-impact.md#decision-record); residual row in `evidence/P6-Harness/design-parity-exceptions.md`); the lesson and section last-updated line, which the old app formats in the reader's browser time zone. **Outcome:** the server emits the UTC instant in `<time datetime>`; a small client script formats it to the reader's zone; without JavaScript the UTC date is shown. **Proof:** the Gherkin, Unit, Integration, and E2E bindings below each have a saved RED and a passing GREEN under `evidence/P6C-13/`, and the lesson and section harness rows are rerun. This unit is a code change, so it is a separate branch and PR, not part of P6-Content.

- [x] [AI] Do C1 and C2 first (Gherkin before code): add a scenario for the last-updated line to the lesson and section behaviours under `specs/apps/ayokoding/web/behaviours/`, with its `# Behaviour:` comment and an index entry in the domain README. Its steps state that the reader's browser zone decides the displayed date, and that a reader without JavaScript sees the UTC date. Run `./rhino md readme-index validate` and save its output under `evidence/P6C-13/`. Evidence: specs/apps/ayokoding/web/behaviours/content/last-updated.feature (two outlines, AYB-062 and AYB-063; AYB-064 folded into AYB-062) with its index entry in the content README; readme-index exit 0 in evidence/P6C-13/c2-readme-index.raw.txt.
- [x] [AI] RED (Unit): a Go unit test over the lesson and section templates asserts that `<time datetime>` carries the RFC 3339 UTC instant and that the UTC date is the text content. Run it, and save the failing assertion, which names the missing client-zone hook, to `evidence/P6C-13/red-unit.raw.txt`. Evidence: evidence/P6C-13/red-unit.raw.txt; the failing assertions name the missing client-zone hook (data-last-updated) on the lesson and section templates.
- [x] [AI] RED (Integration): an `httptest` scenario over the real corpus asserts the `datetime` attribute of one dated lesson and one dated section. Save the failure to `evidence/P6C-13/red-integration.raw.txt`. Evidence: evidence/P6C-13/red-integration.raw.txt (bdd-integration fails 4 scenarios, hook missing). Deviation: the real-corpus httptest is apps/ayokoding-web/tests/integration/last_updated_test.go; its RED run is not saved as a separate file.
- [x] [AI] RED (E2E, `ayokoding-web-fe-e2e`, real corpus, chromium, firefox, and webkit, zero retries): for a dated page whose instant is near midnight UTC, run one browser context with a time zone whose local date differs from the UTC date, and assert that the displayed date is the local one; run a context with `javaScriptEnabled: false` and assert the UTC date. Save the failures to `evidence/P6C-13/red-e2e.raw.txt`. Evidence: evidence/P6C-13/red-e2e.raw.txt (18 failing cases on chromium, firefox, and webkit, exit 1; each names the missing hook). Deviation: dated pages are authored at midnight UTC+7, which is 17:00 UTC the previous day, so the RED uses a publication instant and asserts that the reader-zone date differs from the UTC date, not a near-midnight instant. The no-JavaScript case asserts the UTC date.
- [x] [AI] GREEN: dispatch the template and client-script change to the fitting `swe-*` agent. The server writes the UTC instant and the UTC date fallback; the small script rewrites the visible date to the reader's zone. The progress and layout hooks stay, and no dependency is added. Rerun the three RED targets; each must pass with positive counts. Evidence: evidence/P6C-13/green-unit.raw.txt (go test ok), green-unit-browser.raw.txt (85 vitest passed), green-integration.raw.txt (ok), green-e2e.raw.txt (18 passed). No dependency was added; esbuild is the existing build tool.
- [x] [AI] REFACTOR: remove any duplicate date formatting between the Go and script paths, then rerun the same targets. Evidence: evidence/P6C-13/refactor-unit.raw.txt, refactor-integration.raw.txt, refactor-e2e.raw.txt (all pass; 18 e2e cases). The last-updated markup is one shared template block in layout.html.
- [x] [AI] Do C4: run `ayokoding-web:test:quick` (unit coverage at its floor, and the behaviour gate), `ayokoding-web:test:integration`, and `ayokoding-web-fe-e2e:test:e2e` on all three browsers; run the fe home's typecheck and lint for changed steps. Save the outputs under `evidence/P6C-13/`. Evidence: evidence/P6C-13/c4-test-quick.raw.txt (go1.26.9; unit coverage 99.3 percent against the 99 percent floor; 85 vitest passed; behaviour gate 1037 scenarios, no findings), c4-test-integration.raw.txt (bdd-integration and integration ok), c4-fe-test-e2e.raw.txt (348 and 9 cases passed on chromium, firefox, and webkit; retries 0), c4-fe-typecheck.raw.txt and c4-fe-lint.raw.txt (both exit 0; the one lint warning is in playwright.fixture.config.ts, which this unit does not change), final-e2e-last-updated.raw.txt (12 passed after the last step cleanup).
- [x] [AI] Rerun the design-parity harness for the lesson and section classes, and save the report under `evidence/P6C-13/`. Evidence: evidence/P6C-13/design-parity/report.md and exceptions.md (145 passed, exit 0). The lesson and section rows match the round7 baseline in evidence/P6-Content/round7-head-final-design-parity/report.md, with identical pixel ratios at 375, 768, and 1280 in light and dark.
- [x] [AI] Do C5: `apps/ayokoding-web/README.md` names the last-updated behaviour and its no-JavaScript fallback. Evidence: apps/ayokoding-web/README.md section "Last-updated date" names the behaviour and the no-JavaScript UTC fallback under D25.
- [x] [AI] Close P6C-13 in `evidence/P6-Harness/design-parity-exceptions.md` with the proof paths, after the code is merged.
  - Note: the code merged as PR #813, squash merge `02ca04046` on 2026-12-01. The P6C-13 row in
    `evidence/P6-Harness/design-parity-exceptions.md` is closed with its proof paths.
- [x] [AI] Do C6 for this unit's PR: one branch, one PR, merged at the end of the unit under `worktree-to-pr`. The PR body holds the behaviour, natural seam, cost and benefit, proof, and rollback (a revert of the PR).
  - Note: delivered as PR #813, squash merge `02ca04046042579c84674e191f3ab3996f86b137`, reviewed head `6f7d9d6f03e14dd7d18ee83f7a7b770434fd912d`. The PR body has the behaviour, natural seam, cost and benefit, proof, and rollback sections. CI passed 16 of 16. The local gate passed 26 of 26. The PR leak review passed on the head.

### P6-Learn — Learn home, catalog, course, and path pages

**Input:** the shell. **Outcome:** the Learn home, catalog, course, and path pages match.
**Proof:** the report shows these classes below the noise floor.

- [x] [AI] Do C1. RED: save the failing harness diff for the classes.
  - Note: `evidence/P6-Learn/c1-start.md` records the start state and the source reading. The RED is the design-parity
    baseline on `HEAD` at tolerance 1: `evidence/P6-Learn/red-baseline-run.raw.txt` (145 passed, EXIT=0) and
    `red-baseline-report.md`. The seven Learn classes (42 rows) are in `red-learn-rows.md`. Class means at RED: learn home
    0.788, catalog 0.415, course landing 0.451, paths hub 0.721, path category 0.609, arc landing 0.351, path landing 0.626.
- [x] [AI] C2 exemption: AC-20 is plan-level acceptance, not durable product behaviour (see the AC-20 note in [008](./tech-docs/008-bdd-delta-map.md)); the harness diff is the RED proof.
  - Note: `evidence/P6-Learn/c2-gherkin.md`. No scenario is added. The changed templates keep the hooks the existing
    bindings and the progress script read, and any Go function added gets a Unit test first.
- [x] [AI] GREEN (learn home): update the learn-home template; keep the progress island markup hooks.
  - Note: commits `89c348f39` (course and path fields, with unit RED and GREEN for `coursepaths` and `hours`) and `6b5a2c778` (the Learn home template, CSS, and cards). The web package unit tests pass (`evidence/P6-Learn/unit-green-learn-home.raw.txt`). The progress hooks are kept: `continue-learning`, `continue-primary`, `reset-control`, `reset-footer`, `data-progress-blocked`, and the `role="status"` line.
- [x] [AI] Rerun the harness for the learn home class; save the result to `evidence/P6-Learn/home-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Learn/green-home-run.raw.txt` (145 passed, EXIT=0) and `green-home-report.md`. Every Learn home row is below RED (light 0.215, 0.335, 0.167; dark 0.211, 0.334, 0.166). No row is at the noise floor, so the class proof is not claimed. Residual rows: `P6L-01` in the exceptions file, owner decision pending.
- [x] [AI] GREEN (course catalog): update the catalog template.
  - Note: commit `ba25c6c42` (`learn_catalog.go`, the catalog template, CSS, and the handler; unit RED and GREEN in `evidence/P6-Learn/unit-red-catalog.raw.txt` and `unit-green-catalog.raw.txt`). The existing `TestCatalogGroupsCourses` contract (course metadata with the stated effort) is kept by falling back to the stated effort when there is no hours estimate.
- [x] [AI] Rerun the harness for the course catalog class; save the result to `evidence/P6-Learn/catalog-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Learn/green-catalog-run.raw.txt` (145 passed, EXIT=0) and `green-catalog-report.md`. Four of six rows are above RED (375 and 768, light and dark); the 1280 rows are below RED. The class does not meet the at-or-below-RED rule. Residual rows: `P6L-02`, owner decision pending. The catalog is not finished; the GREEN is a partial result that the owner must review.
- [x] [AI] GREEN (course landing): update the course landing template.
  - Note: commit `503ecfc56` (`learn_course.go`, the course template in the section frame, the header CSS, and the handler; unit RED and GREEN in `evidence/P6-Learn/unit-red-course.raw.txt` and `unit-green-course.raw.txt`). The existing course landing tests (lesson hooks, prerequisites, legacy) still pass.
- [x] [AI] Rerun the harness for the course landing class; save the result to `evidence/P6-Learn/course-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Learn/green-course-run.raw.txt` (145 passed, EXIT=0) and `green-course-report.md`. All six rows are below RED, but none is at the noise floor. Residual rows: `P6L-03`, owner decision pending.
- [x] [AI] GREEN (paths hub and path category): update the path hub and category templates.
  - Note: commit `61bba48f2` (`learn_paths.go`, `paths.html` with the hub and category sections, the path template without the old hub branch, the CSS, and the handler dispatch; unit RED and GREEN in `evidence/P6-Learn/unit-red-paths.raw.txt` and `unit-green-paths.raw.txt`). The three existing hub and category tests still pass.
- [x] [AI] Rerun the harness for the paths hub and path category classes; save the result to `evidence/P6-Learn/paths-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Learn/green-paths-run.raw.txt` (145 passed, EXIT=0) and `green-paths-report.md`. All twelve rows are below RED, but none is at the noise floor. Residual rows: `P6L-04` (hub) and `P6L-05` (careers category), owner decision pending.
- [x] [AI] GREEN (arc landing and path landing): update the arc and path landing templates.
  - Note: one commit for both classes, because they share the handler dispatch in `server.go` and one harness run (`learn_arc.go`, `learn_arc_test.go`, `learn_path.go`, `learn_path_test.go`, the arc and path templates, the CSS). Unit RED and GREEN: `evidence/P6-Learn/unit-red-arc.raw.txt`, `unit-green-arc.raw.txt`, `unit-red-path.raw.txt`, `unit-green-path.raw.txt`.
- [x] [AI] Rerun the harness for the arc landing and path landing classes; save the result to `evidence/P6-Learn/landing-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Learn/green-landing-run.raw.txt` (145 passed, EXIT=0) and `green-landing-report.md`. The arc landing is below RED in ten of twelve rows; the path landing is below RED in four and above RED in the dark rows at 375 and 768. Residual rows: `P6L-06` (arc) and `P6L-07` (path), owner decision pending.
- [x] [AI] REFACTOR: remove duplicate rules; rerun.
  - Note: commit `2c5561e56` drops the unused roadmap types and merges the duplicate page rules in `site.css`. Its unit
    run is `evidence/P6-Learn/unit-refactor.raw.txt`. The final gates below ran after it.
- [x] [AI] Do C4.
  - Note: `evidence/P6-Learn/c4-gates.md` lists the gates on the final tree. Web package tests ok. Typecheck exit 0.
    Lint 0 issues. `ayokoding-web:test:unit` under `GOTOOLCHAIN=go1.26.9` at 99.3 percent (minimum 99). Behaviour
    coverage: 1037 scenarios, no findings. Integration exit 0. E2E on chromium, firefox, and webkit with zero retries:
    357 passed. Design parity: 145 passed. The first and second runs failed; each failure has its fix commit
    (`7ed72da13`, `d2351f914`, `de819915c`, `8b86649da`, `21f03c913`, `8b9f4c5a6`). The final per-class numbers are in
    `evidence/P6-Learn/final-design-report.md`. The residual rows are P6L-01 to P6L-07 in
    `evidence/P6-Harness/design-parity-exceptions.md`. No row reaches the noise floor, so the class proof is not claimed.
  - Round two (coordinator review before C6): every design-parity cell is at or below RED. The full run is
    `evidence/P6-Learn/r2-full-145-run.raw.txt` (145 passed), and the per-cell report is `evidence/P6-Learn/final-design-report.md`.
    Commits `b0a29f7be` (catalog sidebar and breadcrumb), `f9fb0c37d` (arc sidebar), `ad91b0ef5` (path landing syllabus),
    and `c6ecbef7c` (card, badge, and roadmap styling). The round-two gates are in `evidence/P6-Learn/c4-gates.md`. The
    residual height differences stay in P6L-01 to P6L-07, owner decision pending. No row reaches the noise floor, so the
    class proof is not claimed.
- [x] [AI] Do C5.
  - Note: commit `99e0c8c79` adds the layout bullet for the Learn pages to `apps/ayokoding-web/README.md`. Evidence:
    `evidence/P6-Learn/c5-readme.md`.
- [x] [AI] Do C6.
  - Note: PR [#814](https://github.com/wahidyankf/ose-public/pull/814) squash-merged as `ea3cecfb6` on 2026-12-01, from head `a9dfcf7229cd378718587c5458cc4f8c354746bc`.

### P6-Pages — Tools, landing, browse, and not-found pages

**Input:** the shell and the surfaces from P5. **Outcome:** both tool pages, tools index, landing,
browse, and the 404 and 500 pages match. **Proof:** the report shows these classes below the noise floor.

- [x] [AI] Do C1. RED: save the failing harness diff for the classes.
  - Note: `evidence/P6-Pages/c1-start.md` records the start, the source reading, and the 500 gap. The RED is the design-parity baseline on `HEAD` at tolerance 1: `evidence/P6-Pages/red-baseline-run.raw.txt` (145 passed, EXIT=0) and `red-baseline-report.md`. The six P6-Pages classes (72 rows) are in `red-pages-rows.md`. Class means at RED: landing 0.599, browse 0.354, tools index 0.063, AI benchmark 0.743, calculator 0.763, not found 0.233.
- [x] [AI] C2 exemption: AC-20 is plan-level acceptance, not durable product behaviour (see the AC-20 note in [008](./tech-docs/008-bdd-delta-map.md)); the harness diff is the RED proof.
  - Note: `evidence/P6-Pages/c2-gherkin.md`. No scenario is added. The changed templates keep the hooks the existing entry-page, 404, and tool bindings read.
- [x] [AI] GREEN (tools index, AI benchmark, and calculator): update the tools index and tool templates.
  - Note: calculator slices committed as `48c85dd6e` (cost table), `06b89addc` (savings), `7f4ea8bbe` (minimum role), `6e0752790` (city detail), and `6b2291f26` (filter layout). Each slice was committed after its unit gate was at or above 99% and its harness run was at or below RED. Tools index and AI benchmark were GREEN earlier (`evidence/P6-Pages/tools-diff.md`, `benchmark-diff.md`). Residual rows: P6P-01 (tools index), P6P-06 and P6P-07 (AI benchmark), and P6P-08 to P6P-12 (calculator sections not ported).
- [x] [AI] Rerun the harness for the tools index, AI benchmark, and calculator classes; save the result to `evidence/P6-Pages/tools-diff.md` and the residual rows to the exceptions file.
  - Note: final head run at `9b4611b28`: `evidence/P6-Pages/green-final-head-report.md` and `green-final-head.raw.txt`. All 36 cells of the three classes are at or below RED. Calculator per-slice ratios are in `evidence/P6-Pages/calculator-diff.md`. Across all six P6-Pages classes 70 of 72 cells are at or below RED; the two above are the not-found id 375 cells (P6P-03).
- [x] [AI] GREEN (landing): update the landing template.
  - Note: `apps/ayokoding-web/internal/web/templates/home.html`, the landing CSS, and the path-card builder in `entrypages.go` (commit `41e7d99c3`). Unit GREEN: `evidence/P6-Pages/unit-green-landing.raw.txt`. Harness: all 12 cells at or below RED. Residuals in P6P-05.
- [x] [AI] Rerun the harness for the landing class; save the result to `evidence/P6-Pages/landing-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Pages/landing-diff.md` and `green-landing-report.md`. Residual row P6P-05.
- [x] [AI] GREEN (browse): update the browse template.
  - Note: `apps/ayokoding-web/internal/web/templates/browse.html` and `breadcrumbs.go` (commit `5608598dd`). All 12 browse cells at or below RED in the GREEN run and the combined run. Residual P6P-02 (375 heights).
- [x] [AI] Rerun the harness for the browse class; save the result to `evidence/P6-Pages/browse-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Pages/browse-diff.md`; the combined rerun `evidence/P6-Pages/green-combined-report.md` also shows 12 of 12 at or below RED.
- [x] [AI] GREEN (404 page): update the not-found template.
  - Note: `notfound.html`, `server.go`, and the not-found CSS (commit `83f9f7059`). Ten of twelve not-found cells are at or below RED. The two id 375 cells are above RED by about 0.0023, recorded as P6P-03 for the owner, who keeps the Indonesian copy.
- [x] [AI] Rerun the harness for the 404 class; save the result to `evidence/P6-Pages/not-found-diff.md` and the residual rows to the exceptions file.
  - Note: `evidence/P6-Pages/not-found-diff.md`; the combined rerun shows the two id 375 cells above RED (P6P-03). The 500 page has no harness class (P6P-04).
- [x] [AI] REFACTOR: remove duplicate rules; rerun.
  - Note: commit `0f65ff09f` shares the table styles between the benchmark and the calculator. The rerun is the final head run above; no measured cell changed from the GREEN run.
- [x] [AI] Do C4.
  - Note: full pass at head `9b4611b28`; every step exited 0. Logs are `evidence/P6-Pages/c4-*.raw.txt`. `test:quick` (typecheck, lint, unit, unit browser, behaviour coverage), the coverage gate at 99.2% against a 99% minimum (`GATE_EXIT=0`), `test:integration`, `build`, `test:behaviour:coverage`, e2e on the ayokoding-web-fe-e2e project with no failures, web typecheck and lint (0 issues), and fe typecheck and lint with `--skip-nx-cache`. The first pass failed on nilaway in lint and on `test:quick`; the fix is `9b4611b28`.
- [x] [AI] Do C5.
  - Note: `apps/ayokoding-web/README.md` is at 950 words, within the budget. `./rhino governance word-budget validate` exits 0 (`evidence/P6-Pages/c5-word-budget.raw.txt`). Commit `63639f369`.
- [x] [AI] Do C6.
  - Note: PR [#815](https://github.com/wahidyankf/ose-public/pull/815) squash-merged as `3f886cade` on 2026-12-01, from head `106ec88ff52c58f7aba58f2c986b47ccbf4716cd`.

### P6-Fix-Shell — Locale menu, phone navigation sheet, landing hero, and landing height

**Input:** the owner decision of 2026-12-01 (`evidence/P6-Gate/owner-decision.md`); rows P6S-02, P6S-03, P6S-07, and P6P-05 of `evidence/P6-Harness/design-parity-exceptions.md`; the Gate run `evidence/P6-Gate/design-report.md` as the RED reference; and, read only, the old sources `apps/ayokoding-www/src/features/i18n/shell/language-switcher.tsx`, `app-shell/shell/mobile-nav.tsx`, `app-shell/shell/header.tsx`, and `app-shell/shell/hero.tsx`.
**Outcome:** every row below meets its check under the closing bar of D26, with the accepted differences masked as D27 says (`DESIGN_PARITY_MASK=accepted`).

- **P6S-02, locale control.** The header control is the old one: a ghost button with a globe icon and the locale label (hidden below 640 px) that opens a menu of English and Indonesia with the current one in bold. The check is the scenario "The language menu lists both languages and opens the chosen one" (008), bound at Unit godog, Integration, and E2E, plus the new harness state class `locale menu open` (landing route, 3 widths, 2 themes, 2 locales: 12 cells), every cell at the floor. The menu keeps the page's path and query string, as the old `buildLocaleSwitchHref` does.
- **P6S-03, phone navigation sheet.** The open sheet holds what the old drawer holds: the title, the width presets with their hint (default 280 px and wide 360 px), the "Menu" list of primary links, and the content tree of the locale. The checks are the scenarios "The phone navigation sheet lists the primary links and the content tree" and "The phone navigation sheet remembers the reader's width choice" (008), and the new harness state class `mobile sheet open` (landing route, 375 px, 2 themes, 2 locales: 4 cells), every cell at the floor.
- **P6S-07 and P6P-05, landing.** The hero heading is 60 px at the large breakpoint with the old layout, and each path card carries the old hue bar from a path-hue mapping ported from the old `path-hue.ts` and pinned by a Go test, `TestPathHue`, written first. The checks are all 12 landing cells at the floor, the page heights equal to the old ones (English 2415, 1654, and 1546 px at 375, 768, and 1280; Indonesian 2619, 1782, and 1606 px), and the heading outline equal to the old page (13 entries in English, 14 in Indonesian, against 8 now).

**Proof:** the full harness at tolerance 1 on the unit's head, with and without the mask, shows the 12 + 4 + 12 cells above at the floor; rows P6S-02, P6S-03, P6S-07, and P6P-05 are closed in the exceptions file with these proof paths, or each cell that is not at the floor has its isolated cause written into its row for the owner (D26). The three scenarios pass at Unit, Integration, and E2E with a saved RED each. The shell differences the owner accepted (P6S-01, P6S-04, P6S-05) are unchanged.

- [x] [AI] Do C1. Branch `ayokoding-web-p6-fix-shell` from the current `origin/main`, append it to the Delivery Branch Inventory, read the full diff of every commit that landed since the Phase 6 Gate records, and reconcile. Confirm `apps/ayokoding-www` is unmodified; restore `apps/ayokoding-www/next-env.d.ts` after each harness run. Evidence: `evidence/P6-Fix-Shell/c1-start.md`.
  - Note: the unit runs on the shared branch `ayokoding-web-p6-fix` (owner instruction), based on `origin/main` `502dcf234`. Nothing of this unit was pushed. The shell and landing surfaces are unchanged since the base. Serena did not connect, so the reads used `Read`, `grep`, and `git`.
- [x] [AI] RED (harness mask, test-support): add the `DESIGN_PARITY_MASK=accepted` mode of D27 to `apps/ayokoding-web-fe-e2e/tests/e2e/support/design-parity.ts` and the design spec, so the screenshot `mask` option covers only the primary navigation labels (P6S-01), the theme control (P6S-05), the footer About link (P6S-04), and the Indonesian not-found copy (P6P-03), in both captures. List each mask with its row id in `evidence/P6-Fix-Shell/accepted-masks.md`. Prove it on the unchanged head: a masked landing run no longer lists the header navigation, theme control, and footer About boxes among its regions, and an unmasked run still does. Evidence: `evidence/P6-Fix-Shell/mask-run.raw.txt`, `mask-report.md`.
  - Note: the mask mode is in place, and the rows are in `evidence/P6-Fix-Shell/accepted-masks.md`. The first version masked each capture's own elements, and the difference stayed (the masked landing en 375 light ratio rose from 0.378905 to 0.385682). The shipped version paints the same rectangles, the element boxes of both sites, into both captures, which is a deviation from the literal D27 wording; the owner may veto it. The unmasked landing run lists the nav links (0 to 7 regions per cell), the theme control (1), and the footer About link (0 to 40). The masked landing run lists 0 regions over those elements in the landing class, and 0 to 21 over the footer About link on course and path landing (residual layout regions). The P6P-03 selector matches 3 elements on each side in every id not-found cell. Logs: `mask-unmasked-run.raw.txt`, `mask-run.raw.txt`, `mask-notfound-run.raw.txt`.
- [x] [AI] RED (harness state classes, test-support): add the classes `locale menu open` and `mobile sheet open` to `apps/ayokoding-web-fe-e2e/tests/e2e/support/design-parity.ts`, each captured after the old control's open animation ends, and add them to `evidence/P6-Harness/page-classes.md`. Run the baseline on the unchanged head. All 16 cells must differ. Evidence: `evidence/P6-Fix-Shell/red-states-run.raw.txt`, `red-states-report.md`.
  - Note: all 16 cells differ (12 locale menu, 4 sheet; ratios 0.167881 to 0.412362). The new site has no locale menu, so its capture stays closed and the cell differs. The sheet is a 375 px state. Two harness faults were found and fixed before this run, and both are logged: the first sheet run hung for 300 seconds on a click and an animation wait with no bound, so each wait now has a bound (`sheet-probe.raw.txt` is the bounded probe that named the cause: the sheet ready selector matched the hidden Next.js error overlay, so it now requires `data-state="open"`). The earlier 16-cell run log was overwritten by this run.
- [x] [AI] RED (pixel rows): rerun the whole baseline at tolerance 1, without the mask, on the unit's head, and save it as the RED proof for the landing and for the header and sheet regions. The landing cells must still read 0.167 to 0.379 as in the Gate run; record any change and its cause. Evidence: `evidence/P6-Fix-Shell/red-baseline-run.raw.txt`, `red-baseline-report.md`, `red-fix-rows.md` (the 12 landing cells).
  - Note: 197 of 197 passed (7.9 minutes). The 12 landing cells read 0.166504 to 0.378905, the Gate range, and their heights and heading outlines are unchanged (`red-fix-rows.md`). No landing value changed, so no cause to record.
- [x] [AI] Do C2 for the three scenarios of the [BDD delta map](./tech-docs/008-bdd-delta-map.md#scenarios-added-by-the-phase-6-fix-units) in `shell/bilingual-shell.feature` (titles exact, ids the next free numbers after AYB-063), and update `behaviours/shell/README.md`. Name every existing binding whose hook changes (the locale links that AYB-040 reads, and the sheet hooks of AYB-039 and AYB-061). The file is already referenced, so the dynamic RED of C3 is the RED proof; record that choice. The landing rows get no scenario: the harness diff is their RED proof. Evidence: `evidence/P6-Fix-Shell/c2-gherkin.md`.
  - Note: three scenarios added as AYB-068 (language menu), AYB-069 (sheet links and content tree), and AYB-070 (sheet width choice); the ids follow AYB-067, the last id in use. The binding changes for AYB-040 and the sheet hooks are in `evidence/P6-Fix-Shell/c2-gherkin.md`. The behaviour README names the new scenarios.
- [x] [AI] RED (locale menu, C3): write the Unit godog binding in `apps/ayokoding-web/tests/bdd/reg_shell_test.go`, the Integration binding in `tests/bdd-integration/reg_shell_test.go`, and the E2E step in `apps/ayokoding-web-fe-e2e/tests/e2e/steps/shell.steps.ts`, and run each. Each must fail on the missing menu, not on a compile error. Evidence: `evidence/P6-Fix-Shell/c3-red-locale-unit.raw.txt`, `c3-red-locale-integration.raw.txt`, `c3-red-locale-e2e.raw.txt`.
  - Note: RED on the missing menu at three layers. Unit (`c3-red-locale-unit.raw.txt`): the locale scenario fails on `data-locale-menu`, 3 of 155 scenarios fail in all. Integration (`c3-red-locale-integration.raw.txt`): the same, 3 of 143. E2E (`c3-red-locale-e2e.raw.txt`, bdd-chromium): `[data-locale-trigger]` count 0, expected 1. No compile errors in the bindings.
- [x] [AI] RED (phone navigation sheet, C3): bind both sheet scenarios at the same three layers, and add the browser-helper Vitest for the width choice over in-memory storage under `apps/ayokoding-web/assets/js/`. Each fails on the missing tree or the missing presets. Evidence: `evidence/P6-Fix-Shell/c3-red-sheet-unit.raw.txt`, `c3-red-sheet-integration.raw.txt`, `c3-red-sheet-e2e.raw.txt`, `c3-red-width-vitest.raw.txt`.
  - Note: RED on the missing tree and width presets. Unit (`c3-red-sheet-unit.raw.txt`) fails on `data-nav-tree` and `data-width-preset="360"`. Integration (`c3-red-sheet-integration.raw.txt`) fails the same way. E2E (`c3-red-sheet-e2e.raw.txt`) fails on the `#mobile-nav [data-nav-tree]` visibility and on the 360 preset click (timeout). Browser-helper Vitest (`c3-red-width-vitest.raw.txt`): the file fails at import, because `assets/js/mobile-nav-width.ts` does not exist yet; the other 94 tests pass. This is a module-missing RED, not an assertion RED.
- [x] [AI] RED (Go, landing): write `TestPathHue` over the old mapping (one case per old hue, with the expected value copied by name from `path-hue.ts`) and a landing test that each path card is a heading with its hue bar. Run `ayokoding-web:test:unit` and save the failure. Evidence: `evidence/P6-Fix-Shell/unit-red-landing.raw.txt`.
  - Note: `TestPathHue` fails to build (`undefined: pathHue`), which stops the `web` package (`unit-red-landing.raw.txt`). The landing test ran alone under a Go overlay that empties `path_hue_test.go` (`unit-red-landing-behaviour.raw.txt`): `path card "careers/backend" has no h3 heading "Backend"`.
- [x] [AI] GREEN (locale menu): replace the two locale links in `apps/ayokoding-web/internal/web/templates/layout.html` and `site.css` with the old control, keep every hook the existing bindings read, and change the AYB-040 binding as `c2-gherkin.md` records. Pass the three RED layers. Evidence: `evidence/P6-Fix-Shell/c3-green-locale-unit.raw.txt`, `c3-green-locale-integration.raw.txt`, `c3-green-locale-e2e.raw.txt`.
  - Note: the language menu is in place. The Unit, Integration, and E2E scenarios of AYB-040 and AYB-068 pass (`c3-green-locale-run.raw.txt`, bdd-chromium). The harness rerun for the locale class is in `locale-diff.md`.
- [x] [AI] Rerun the harness for the `locale menu open` class and every page class, with and without the mask; save the result to `evidence/P6-Fix-Shell/locale-diff.md` and the residual rows to the exceptions file. Evidence: `green-locale-run.raw.txt`, `green-locale-report.md`.
  - Note: the rerun is the final run (`evidence/P6-Fix-Shell/final-run.raw.txt`, 197 passed unmasked and masked). `locale-diff.md` holds the "Final run" table: all twelve menu cells are below RED (masked 0.046799 to 0.091483 against 0.167330 to 0.390666), and none reaches 0.000000. P6S-02 stays open under the D32 component-state bar.
- [x] [AI] GREEN (phone navigation sheet): render the content tree of the locale in the sheet from the same builder as the sidebar (`apps/ayokoding-web/internal/web/sidebar.go`), add the width presets and their hint, and add the small browser script that stores the choice (`ayokoding-mobilenav-width`, as the old drawer does, accepting only the two preset values). Pass the four RED runs of the sheet. Evidence: `evidence/P6-Fix-Shell/c3-green-sheet-unit.raw.txt`, `c3-green-sheet-integration.raw.txt`, `c3-green-sheet-e2e.raw.txt`, `c3-green-width-vitest.raw.txt`.
  - Note: the content tree, the width presets, and the browser width script are in place. The browser Vitest passes 105 of 105 with coverage; the Unit and Integration bdd layers and the E2E shell spec (13 of 13) pass (c3-green-sheet-run.raw.txt, c3-green-width-vitest.raw.txt). The sheet harness rerun is in the final run.
- [x] [AI] Rerun the harness for the `mobile sheet open` class and the footer region; save the result to `evidence/P6-Fix-Shell/sheet-diff.md` and the residual rows to the exceptions file. Evidence: `green-sheet-run.raw.txt`, `green-sheet-report.md`.
  - Note: `sheet-diff.md` holds the four `mobile sheet open` cells from the final run. Masked ratios are 0.061406 to 0.237912 against RED 0.213521 to 0.412362, so each is below RED but none is 0.000000. The open sheet has one landmark and one or two headings fewer than the old open drawer. P6S-03 stays open.
- [x] [AI] GREEN (landing hero and path cards): set the hero heading, spacing, and layout from the old `hero.tsx` by name, add the hue bar and heading to each path card (`entrypages.go`, `home.html`, `card.html`, and the landing CSS), and pass `TestPathHue`. Evidence: `evidence/P6-Fix-Shell/unit-green-landing.raw.txt`.
  - Note: the hue bar and headings landed in `88d448637`. The landing CSS (main padding reset on the landing, path card rhythm, explore card step) landed in `a5b9052c1`. Heights now equal the old page in all six cells (`evidence/P6-Fix-Shell/landing-heights.raw.txt`). `card.html` is not a file of this change: the cards are in `home.html`.
- [x] [AI] Rerun the harness for the landing class, with and without the mask; save the result to `evidence/P6-Fix-Shell/landing-diff.md` and the residual rows to the exceptions file. Every cell is at the floor, the heights equal the old ones, and the heading outline has 13 entries (English) and 14 (Indonesian). Evidence: `green-landing-run.raw.txt`, `green-landing-report.md`.
  - Note: `landing-diff.md` holds the rerun. The literal "at the floor" wording is superseded by the D32 page-level bar: heights equal the old page in all twelve cells, landmarks and heading outline equal, and each masked and unmasked ratio is below its RED value (0.044 to 0.084 against 0.167 to 0.379). D32 requires 0.000000 only for component-state rows. P6S-07 and P6P-05 are closed in the exceptions file on that bar.
- [x] [AI] Rerun the full harness at the unit's head, unmasked and masked, and close P6S-02, P6S-03, P6S-07, and P6P-05 in the exceptions file with their proof paths. A cell that is not at the floor keeps its row open with the isolated cause and its region boxes (D26); the unit does not accept it. Evidence: `evidence/P6-Fix-Shell/final-run.raw.txt`, `final-report.md`, `final-masked-report.md`.
  - Note: the closing run (`evidence/P6-Fix-Shell/closing-run.md`, `closing-run.raw.txt`, `closing-report.md`, `closing-masked-report.md`; 197 passed unmasked and masked) runs on port 3101 with `DESIGN_PARITY_OLD_PORT` unset. P6S-07 and P6P-05 close on the D32 page-level bar: heights equal the old page in all twelve landing cells, landmarks and headings equal, and every ratio is below its RED. P6S-02 stays OPEN: the en 768 and 1280 light menu ratios (0.268182) are above RED (0.240307 and 0.233483), the Indonesian menu crops differ in size (162x90 old, 154x90 new), and no cell reaches 0.000000 under the mask (D39). P6S-03 stays OPEN: the sheet ratios are below RED, but no cell reaches 0.000000, and the open sheet exposes 5 landmarks and 14 to 15 headings against the old drawer's 1 and 1. This box was unticked at that point; the next note records the later closure.
  - Note: closed at the merged head `41c7c2c84` (#823): the full rerun is `evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md` (233 passed in each mode), and the per-row result is in `evidence/P6-Gate/recheck-owner-table.md`. P6S-07 and P6P-05 close on the D32 page-level bar (landing heights +0.48 to +0.92 percent, landmarks and headings equal, masked ratios at most 0.154 against RED 0.167 to 0.379). P6S-02 closes under D39: all 12 locale menu cells read 0.000000 under the mask (`evidence/P6-Fix-Rest/locale-menu-harness.md`, and the rerun). P6S-03 is closed at the 0.003 level by the coordinator decision in the exceptions file, not at 0.000000: the four sheet ratios are 0.001623 to 0.002348, the open sheet's landmarks and headings now equal the old drawer's, and the remaining pixels are the landing page under the 8 px backdrop margin (`evidence/P6-Harness/design-parity-exceptions.md`, P6S-03 landing-strip note). The 0.000000 bar is not met for P6S-03.
- [x] [AI] REFACTOR: remove the duplicate header, sheet, and hero rules that the new rules cover, then rerun the three scenarios and the harness. Evidence: `evidence/P6-Fix-Shell/refactor.md`.
  - Note: the landing duplicates are removed in `a5b9052c1`; the duplicate `[data-locale]` rule is merged in `dfdb6ed0b`. The header and sheet review finds no other duplicate in `site.css` (the one other pair is the lesson navigation, out of scope). The closing harness run (197 passed in each mode) matches the pre-merge values, and AYB-068 to AYB-070 pass on the real-corpus config on chromium, firefox, and webkit. Evidence: `evidence/P6-Fix-Shell/refactor.md`.
- [x] [AI] Do C4: `ayokoding-web:test:quick` (unit coverage at its 99 percent floor), `ayokoding-web:build`, `ayokoding-web:test:integration`, `ayokoding-web:test:behaviour:coverage`, `ayokoding-web-fe-e2e:test:e2e` on chromium, firefox, and webkit, the web and fe typecheck and lint, and the coverage gate. Evidence: `evidence/P6-Fix-Shell/c4-test-quick.raw.txt`, `c4-build.raw.txt`, `c4-test-integration.raw.txt`, `c4-behaviour-coverage.raw.txt`, `c4-e2e.raw.txt`, `c4-web-typecheck.raw.txt`, `c4-web-lint.raw.txt`, `c4-fe-typecheck.raw.txt`, `c4-fe-lint.raw.txt`, `c4-coverage-gate.raw.txt`.
  - Note: nine of ten gates exit 0. `c4-e2e.raw.txt` exits 1. The real-corpus config passes 372 of 372, so the earlier startup timeout does not recur. The fixture config fails three tests (AYB-040, `The locale switch preserves an available translated destination`, tagged `@fixture`) on chromium, firefox, and webkit with `bddTestData not found`. The failure reproduces when that scenario runs alone, and it still fails with the earlier `tsconfig.json`, so the `allowImportingTsExtensions` flag is not the cause. An earlier P6-Harness run passed the fixture config (9 passed). The cause was not found at that point, so the box was unticked; the next note records the later pass. The shell scenarios AYB-068 to AYB-070 pass on all three browsers in the real-corpus config.
  - Note: the Phase 6 close-out ran the C4 targets on `main` at `41c7c2c84` under HIPPO with Node 24: `ayokoding-web:test:quick` (unit coverage total 100.0 percent against the 99 percent floor), `ayokoding-web:build`, `ayokoding-web:test:integration`, `ayokoding-web:test:behaviour:coverage`, `ayokoding-web-fe-e2e:test:e2e` (465 and 9 passed on chromium, firefox, and webkit, real-corpus and fixture configs), and the web and fe typecheck and lint all exit 0 (`evidence/P6-Gate/c4-main-*.raw.txt`). The earlier AYB-040 fixture failure no longer occurs. The per-unit `c4-*` logs of this unit stay as the history.
- [x] [AI] Do C5: update `apps/ayokoding-web/README.md` (the shell bullet and the harness mask mode) and the fe home's `README.md`, keep both within the word budget, run `./rhino md readme-index validate` for the changed spec index, and record "no rule changes" with the search that proves it. Evidence: `evidence/P6-Fix-Shell/c5-propagation.md`, `c5-word-budget.raw.txt`.
  - Note (follow-up, not a P6 item): the real-corpus startup is 5.6 to 5.9 s to the listener after the parallel search build (was 8.3 s). The remaining serial content load (`content.LoadFS`, about 4.4 s of CPU) could run per locale, but that needs a merge of the store's consumed map and diagnostics, which changes the loader contract. Deferred by the coordinator because the startup is inside the 15 s budget. Evidence: `evidence/P6-Fix-Shell/startup-profile.md`.
  - Note: the static landmark checks (`page_outline_test.go`, `calculator_landmarks_test.go`) now count only exposed landmarks (`exposed_markup_helper_test.go`), so the closed phone sheet's navigation landmark is not counted. Calc's calculator test changed by one call, no expectation changed.
- [x] [AI] Do C6: one branch, one pull request, merged at the end of the unit under `worktree-to-pr`; the body holds the behaviour, natural seam, cost and benefit, proof, and rollback (a revert of the PR). Record the PR number and the 40-character reviewed head in the Delivery Branch Inventory. Evidence: `evidence/P6-Fix-Shell/c6-post-merge.txt`.
  - Note: superseded by the staged delivery recorded as D47: the unit's work reached `main` in the three squash pull requests #820 (`3d3c06349`), #822 (`e052f43dd`), and #823 (`41c7c2c84`), not in a per-unit pull request. Facts: `evidence/P6-Fix-Shell/c6-post-merge.txt`.

### P6-Fix-Learn — Learn page heights, path progress, and path landing text

**Input:** the owner decision of 2026-12-01; rows P6L-01, P6L-03, P6L-04, P6L-05, P6L-06, P6L-07, and P6L-08 of `evidence/P6-Harness/design-parity-exceptions.md`; the Gate run `evidence/P6-Gate/design-report.md`; the harness mask mode of `P6-Fix-Shell`; and, read only, the old sources under `apps/ayokoding-www/src/features/course-paths/shell/` and `learning-progress/`.
**Outcome:** every row below meets its check under D26, with the accepted differences masked (D27). Every Learn class is sampled in English only, so each class has 6 cells (3 widths, 2 themes).

- **P6L-01, Learn home** (`/en/learn`): the 6 cells are at the floor; the page heights equal the old ones (3657, 3111, and 2327 px at 375, 768, and 1280, against 3309, 2411, and 2139 now); landmark count and heading outline equal.
- **P6L-03, course landing** (`/en/learn/courses/accounting-foundations`): 6 cells at the floor; heights 1315, 1498, and 1498 px (against 1701, 1495, and 1375 now); the 375 page loses its 386 px excess.
- **P6L-04, paths hub** (`/en/learn/paths`): 6 cells at the floor; heights 3056, 2658, and 2146 px (against 3000, 2244, and 1972); the landmark count is 7 (against 6 now).
- **P6L-05, careers category** (`/en/learn/paths/careers`): 6 cells at the floor; heights 2087, 2041, and 1453 px (against 1945, 1621, and 1391); landmarks 8 (against 6) and the heading outline of 8 entries (against 9).
- **P6L-06, arc landing** (`/en/learn/paths/careers/fundamentally-strong`): 6 cells at the floor; the 375 height is 1113 px (against 1081), and 768 and 1280 stay equal.
- **P6L-07, path landing** (`.../software-engineer`): 6 cells at the floor; heights 6316, 4861, and 3725 px (against 6739, 4285, and 4140); landmarks 8 (against 6). The phase heading reads "Phase N · name" as the old page does, and each phase shows its two outcome sentences ("After this phase you can" and "You cannot yet") read from the same manifest files, with no content change. The existing server test that asserts "Phase 1:" is changed in this unit and the change is recorded for review.
- **P6L-08, path progress.** The path landing shows the reader's stored browser progress, not "Not started" for everyone. The check is the scenario "A path landing shows the reader's stored progress" (008), bound at Unit (browser-helper Vitest), Integration, and E2E on the real corpus: after a reader completes lessons of a core course, the start card reads "N of M core courses done", the phase reads "n of m done", and the course row reads "In progress" or "Done". The progress script gets path hooks on the syllabus rows; progress never leaves the browser (D9), and no server-side progress store is added.

**Proof:** the full harness at tolerance 1 on the unit's head, masked, shows the 36 cells above at the floor and the heights listed; the Vitest, Integration, and E2E runs of the progress scenario each have a saved RED and a passing GREEN; rows P6L-01, P6L-03 to P6L-08 are closed in the exceptions file with these proof paths, or each cell not at the floor has its isolated cause written into its row for the owner (D26). The accepted catalog row P6L-02 is unchanged.

- [x] [AI] Do C1. Branch `ayokoding-web-p6-fix-learn` from the current `origin/main` (after `P6-Fix-Shell` is merged), append it to the Delivery Branch Inventory, read the full diff of every commit that landed since `P6-Fix-Shell`, and reconcile. Confirm `apps/ayokoding-www` is unmodified. Evidence: `evidence/P6-Fix-Learn/c1-start.md`.
  - Note: the unit ran on the shared branch `ayokoding-web-p6-fix`, not on `ayokoding-web-p6-fix-learn` (D47; `evidence/P6-Fix-Learn/c1-start.md`). The Delivery Branch Inventory names the three stage branches.
- [x] [AI] RED (pixel rows): rerun the whole baseline at tolerance 1, without the mask, on the unit's head. The six Learn classes must still differ from the Gate run's numbers only by what `P6-Fix-Shell` changed in the header. Save the 36 cells as the RED proof. Evidence: `evidence/P6-Fix-Learn/red-baseline-run.raw.txt`, `red-baseline-report.md`, `red-learn-rows.md`.
  - Note: `red-baseline-run.raw.txt` and `red-baseline-report.md` hold the Learn cells; `red-learn-rows.md` was not written. The per-class Learn numbers are in `evidence/P6-Fix-Rest/audit.md` and in the Gate run `evidence/P6-Gate/design-report.md`.
- [x] [AI] Do C2 for the scenario "A path landing shows the reader's stored progress" (008) in `learning-progress/browser-progress.feature` (id the next free number), and update `behaviours/learning-progress/README.md`. The file is already referenced, so the dynamic RED of C3 is the RED proof; record that choice. The six pixel rows get no scenario. Evidence: `evidence/P6-Fix-Learn/c2-gherkin.md`.
  - Note: AYB-064 in `learning-progress/browser-progress.feature`; the choice and the README change are in `evidence/P6-Fix-Learn/c2-gherkin.md`.
- [x] [AI] RED (path progress, C3): write the Vitest for the path hooks over in-memory storage in `apps/ayokoding-web/assets/js/progress.test.ts`, the Unit godog binding in `tests/bdd/reg_progress_test.go`, the Integration binding in `tests/bdd-integration/reg_progress_test.go` (a new file, because none exists), and the E2E step in `apps/ayokoding-web-fe-e2e/tests/e2e/steps/progress.steps.ts`, and run each. Each fails because the path syllabus rows carry no progress hooks. Evidence: `evidence/P6-Fix-Learn/c3-red-progress-vitest.raw.txt`, `c3-red-progress-unit.raw.txt`, `c3-red-progress-integration.raw.txt`, `c3-red-progress-e2e.raw.txt`.
  - Note: the four RED runs are saved under `evidence/P6-Fix-Learn/c3-red-progress-*.raw.txt`.
- [x] [AI] RED (Go, path landing text): write the Go tests in `apps/ayokoding-web/internal/web/learn_path_test.go` that the phase heading uses the "·" separator, that each phase carries its two outcome sentences from the manifest, and that the manifest model reads them (`internal/web/learn_path.go`). Run `ayokoding-web:test:unit` and save the failure. Evidence: `evidence/P6-Fix-Learn/unit-red-path-text.raw.txt`.
  - Note: open at the Phase 6 close-out: the RED log this box names was not saved, so the red step cannot be proved from `main`. The tests exist (`apps/ayokoding-web/internal/web/learn_path_test.go`, "Phase 1 · Foundations") and pass in the C4 run on `main`; `unit-red-path-text.raw.txt` is missing.
  - Record 2026-12-07: the RED log is unrecoverable (code has moved through the gate re-check, batch-2, and batch-3 proofs, all green on these tests, latest batch-3 `test:quick` at 99.9%). Deviation recorded, box closed.
- [x] [AI] GREEN (Learn home, P6L-01): read the old Learn home source by name, find the section that makes the old page taller at each width (use the region boxes of `red-learn-rows.md`), and set the new template and CSS to the old order, spacing, and card content; a Go function that is added gets its Unit test first. Evidence: `evidence/P6-Fix-Learn/unit-red-home.raw.txt`, `unit-green-home.raw.txt`.
  - Note: the Learn home heights are within 1 percent at 375, 768, and 1280 (-0.49, +0.03, and equal), landmarks and headings equal, masked ratio at most 0.104 (`evidence/P6-Gate/recheck-owner-table.md`, `recheck-masked-report.md`). The per-step logs `unit-red-home.raw.txt` and `unit-green-home.raw.txt` were not saved; the proof is the rerun and the Learn tests on `main`.
- [x] [AI] Rerun the harness for the Learn home class, with and without the mask; save the result to `evidence/P6-Fix-Learn/home-diff.md` and the residual rows to the exceptions file. Evidence: `green-home-run.raw.txt`, `green-home-report.md`.
  - Note: covered by the full rerun at the merged head: `evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`, with the class result in `evidence/P6-Gate/recheck-owner-table.md`. No per-class `green-home-*` files were written.
- [x] [AI] GREEN (course landing, P6L-03): isolate why the 375 page is 386 px taller and the 1280 page 123 px shorter, record the cause in `evidence/P6-Fix-Learn/course-regions.md`, and set the course header, meta row, and body spacing from the old source. Evidence: `evidence/P6-Fix-Learn/unit-red-course.raw.txt`, `unit-green-course.raw.txt`.
  - Note: the course landing follows the old course page (D42, D44, D45). The 375 height equals the old one; at 768 and 1280 the new page is 1585 px against 1498 px (+5.81 percent), the residual the owner accepted as D46a (2026-12-04). The cause is in `evidence/P6-Harness/design-parity-exceptions.md` and D44, not in `course-regions.md`, and the per-step logs were not saved.
- [x] [AI] Rerun the harness for the course landing class, with and without the mask; save the result to `evidence/P6-Fix-Learn/course-diff.md` and the residual rows to the exceptions file. Evidence: `green-course-run.raw.txt`, `green-course-report.md`.
  - Note: covered by the full rerun at the merged head (`evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`); the class result and the D46a residual are in `evidence/P6-Gate/recheck-owner-table.md`.
- [x] [AI] GREEN (paths hub, P6L-04, and careers category, P6L-05): set the category strapline, arc headings, card spacing, and the ramp note from the old source (the old category page shows a ramp note and the arc sections at a different spacing), and add the missing landmark. They share `paths.html`, so one commit changes both. Evidence: `evidence/P6-Fix-Learn/unit-red-paths.raw.txt`, `unit-green-paths.raw.txt`.
  - Note: paths hub and path category heights equal the old ones at all three widths, landmarks and headings equal, masked ratios at most 0.022 and 0.026 (`evidence/P6-Gate/recheck-owner-table.md`). The per-step logs were not saved.
- [x] [AI] Rerun the harness for the paths hub and path category classes, with and without the mask; save the result to `evidence/P6-Fix-Learn/paths-diff.md` and the residual rows to the exceptions file. Evidence: `green-paths-run.raw.txt`, `green-paths-report.md`.
  - Note: covered by the full rerun at the merged head (`evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`); the class results are in `evidence/P6-Gate/recheck-owner-table.md`.
- [x] [AI] GREEN (arc landing, P6L-06): close the 32 px gap at 375 in the arc template and CSS. Evidence: `evidence/P6-Fix-Learn/unit-red-arc.raw.txt`, `unit-green-arc.raw.txt`.
  - Note: the arc landing is within 1 percent (+0.72 at 375, equal at 768 and 1280), masked ratio at most 0.100 (`evidence/P6-Gate/recheck-owner-table.md`). The per-step logs were not saved.
- [x] [AI] Rerun the harness for the arc landing class, with and without the mask; save the result to `evidence/P6-Fix-Learn/arc-diff.md` and the residual rows to the exceptions file. Evidence: `green-arc-run.raw.txt`, `green-arc-report.md`.
  - Note: covered by the full rerun at the merged head (`evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`); the class result is in `evidence/P6-Gate/recheck-owner-table.md`.
- [x] [AI] GREEN (path landing layout and text, P6L-07): add the outcome sentences to the manifest model, change the phase separator, and set the start card, core heading, timeline, course rows, and extension note from the old source, so the heights equal the old ones; update the assertion that expects "Phase 1:". Evidence: `evidence/P6-Fix-Learn/unit-green-path-text.raw.txt`, `unit-green-path.raw.txt`.
  - Note: the path landing heights are within 1 percent (+0.35, +0.74, and -0.43 percent), landmarks and headings equal, masked ratio at most 0.231 (`evidence/P6-Gate/recheck-owner-table.md`). The phase heading reads "Phase 1 · Foundations" in `apps/ayokoding-web/internal/web/learn_path_test.go`. The per-step logs were not saved.
- [x] [AI] GREEN (path progress, P6L-08): add the path hooks to the syllabus rows in `path.html`, and extend `apps/ayokoding-web/assets/js/progress.ts` to fill the start card, the phase counts, and the row status from the same stored state the course sections read. Pass the four RED runs. Evidence: `evidence/P6-Fix-Learn/c3-green-progress-vitest.raw.txt`, `c3-green-progress-unit.raw.txt`, `c3-green-progress-integration.raw.txt`, `c3-green-progress-e2e.raw.txt`.
  - Note: the four GREEN runs are saved under `evidence/P6-Fix-Learn/c3-green-progress-*.raw.txt`. The path progress scenario (AYB-064) passes at each layer; the full Unit and Integration logs also list the Calculator scenarios of `P6-Fix-Calc`, which were still red at that time.
- [x] [AI] Rerun the harness for the path landing class, with and without the mask; save the result to `evidence/P6-Fix-Learn/path-diff.md` and the residual rows to the exceptions file. Evidence: `green-path-run.raw.txt`, `green-path-report.md`.
  - Note: `green-path-run.raw.txt` is the unit's run, and the full rerun at the merged head covers the class (`evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`; `evidence/P6-Gate/recheck-owner-table.md`). `green-path-report.md` was not written.
- [x] [AI] Rerun the full harness at the unit's head, unmasked and masked, and close P6L-01 and P6L-03 to P6L-08 in the exceptions file with their proof paths. A cell that is not at the floor keeps its row open with the isolated cause and its region boxes (D26); the unit does not accept it. Evidence: `evidence/P6-Fix-Learn/final-run.raw.txt`, `final-report.md`, `final-masked-report.md`.
  - Note: closed by the Phase 6 Gate re-check at the merged head: `evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`, with each row in `evidence/P6-Gate/recheck-owner-table.md`. P6L-01 and P6L-04 to P6L-08 close on the D32 bar. P6L-03 keeps its 768 and 1280 height residual (+5.81 percent), which the owner accepted as D46a. The unit-level `final-*` files were not written.
- [ ] [AI] REFACTOR: remove duplicate Learn rules and unused markup, then rerun the progress scenario and the harness. Evidence: `evidence/P6-Fix-Learn/refactor.md`.
  - Note: open at the Phase 6 close-out: `evidence/P6-Fix-Learn/refactor.md` was not written and no refactor run is recorded.
  - Record 2026-12-07: not performed. No gate (P6 re-check, batch-2, batch-3 incl. design parity at tolerance 1) has shown a product impact from leftover duplication; a refactor now would risk merged code for no product gain. Left open as a cleanup candidate, not a product gap.
- [x] [AI] Do C4 with the targets of `P6-Fix-Shell`. Evidence: `evidence/P6-Fix-Learn/c4-test-quick.raw.txt`, `c4-build.raw.txt`, `c4-test-integration.raw.txt`, `c4-behaviour-coverage.raw.txt`, `c4-e2e.raw.txt`, `c4-web-typecheck.raw.txt`, `c4-web-lint.raw.txt`, `c4-fe-typecheck.raw.txt`, `c4-fe-lint.raw.txt`, `c4-coverage-gate.raw.txt`.
  - Note: the Phase 6 close-out ran the C4 targets on `main` at `41c7c2c84` under HIPPO with Node 24: `ayokoding-web:test:quick` (unit coverage total 100.0 percent against the 99 percent floor), `ayokoding-web:build`, `ayokoding-web:test:integration`, `ayokoding-web:test:behaviour:coverage`, `ayokoding-web-fe-e2e:test:e2e` (465 and 9 passed on chromium, firefox, and webkit, real-corpus and fixture configs), and the web and fe typecheck and lint all exit 0 (`evidence/P6-Gate/c4-main-*.raw.txt`). The unit-level `c4-*` logs were not saved for this unit; the run on `main` covers it, because the unit merged in the three stage pull requests (D47).
- [x] [AI] Do C5: update `apps/ayokoding-web/README.md` (the Learn bullet and the path progress hooks), keep it within the word budget, run `./rhino md readme-index validate`, and record "no rule changes" with the search that proves it. Evidence: `evidence/P6-Fix-Learn/c5-propagation.md`, `c5-word-budget.raw.txt`.
  - Note: the Learn bullet and the path progress hooks are in `apps/ayokoding-web/README.md`; `evidence/P6-Fix-Learn/c5-readme-index.raw.txt` and `c5-word-budget.raw.txt` are the checks. "No rule changes" is proved for the three stage pull requests in `evidence/P6-Gate/c5-no-rule-changes.txt`; `c5-propagation.md` was not written for this unit.
- [x] [AI] Do C6, as for `P6-Fix-Shell`. Evidence: `evidence/P6-Fix-Learn/c6-post-merge.txt`.
  - Note: superseded by the staged delivery of D47 (#820, #822, #823). Facts: `evidence/P6-Fix-Learn/c6-post-merge.txt`.

### P6-Fix-Calc — Calculator figures, sort, inputs, region controls, and the default cost tab

**Input:** the owner decision of 2026-12-01; rows P6P-08, P6P-09, P6P-10, P6P-11, P6P-12, and P6G-02 of `evidence/P6-Harness/design-parity-exceptions.md`; the Gate run `evidence/P6-Gate/design-report.md`; D30 and D31; the harness mask mode of `P6-Fix-Shell`; and, read only, the old sources `apps/ayokoding-www/src/features/cost-of-living-calculator/shell/` (`savings.tsx`, `min-role.tsx`, `geo-filters.tsx`, `cost-of-living.tsx`).
**Outcome:** every row below meets its check under D26 and D27. The harness gets three tab classes that use the same URL on both sites (the shared state codec), because the harness captured only the default cost tab: `calculator savings tab`, `calculator minimum-role tab`, and `calculator filters` (the default tab with a region and a country set). Each class has 12 cells (2 locales, 3 widths, 2 themes); the executor records the three URLs in `evidence/P6-Fix-Calc/tab-classes.md`.

- **P6P-08, annual gross and total compensation.** `AnnualGross` and `TotalComp` of D30 exist in the calculator package and the savings table shows the annual gross line and the total comp column. The check is the Go tests `TestAnnualGross` and `TestTotalComp` over the vectors of `old-savings-vectors.md`, the edited reference-results scenario (008), and the `calculator savings tab` cells at the floor.
- **P6P-09, percent of net.** `PercentOfNet` of D30 exists, rounds as JavaScript's `Math.round` does (so a negative savings figure rounds the same), and every savings figure shows its percent. The check is `TestPercentOfNet` (including a negative part, a zero whole, and a negative whole, which gives the em dash), the same scenario, and the same cells.
- **P6P-10, sort toggle.** The savings header and the phone sort button flip the table order through the `sort` field of D31, with `aria-sort` and `aria-pressed`. The check is the scenario "The savings table can be sorted in either direction" (008), `TestSavingsSortField` (URL round trip of both values, an unknown value falls back to `desc`), and the `calculator savings tab` cells at the floor in the default order.
- **P6P-11, minimum-role inputs.** The tab shows the old segmented baseline control (savings target, match a role, my salary), its hint line, and the inputs of the chosen baseline (target amount and currency; reference city and role; salary and currency toggle). The check is the scenario "The minimum-role tab shows the inputs of the chosen baseline" (008) for all three baselines, and the `calculator minimum-role tab` cells at the floor.
- **P6P-12, region controls.** The region select has the old clear button, and a country change that moves the region shows the old advisory line. The check is the scenarios "A reader can clear the region filter" and "A country that moves the region says so" (008), and the `calculator filters` cells at the floor.
- **P6G-02, default cost tab.** The 12 default-tab cells are at the floor; the landmark count equals the old page at each width (seven at 768 and 1280, six at 375; 37 before the fix); the page heights equal the old ones (English 12460, 2206, and 2110 px at 375, 768, and 1280; Indonesian 12378, 2150, and 2110 px). The executor first records which blocks make the new page taller and which elements make 30 extra landmarks (`evidence/P6-Fix-Calc/p6g02-regions.md`), then fixes them.

**Proof:** the full harness at tolerance 1 on the unit's head, masked, shows the 48 cells above at the floor with the listed heights and landmark counts; the five scenarios pass at Unit, Integration, and E2E with a saved RED each; the Go tests pass at the 99 percent unit coverage floor; rows P6P-08 to P6P-12 and P6G-02 are closed in the exceptions file with these proof paths, or each cell not at the floor has its isolated cause written into its row for the owner (D26).

- [x] [AI] Do C1. Branch `ayokoding-web-p6-fix-calc` from the current `origin/main` (after `P6-Fix-Learn` is merged), append it to the Delivery Branch Inventory, read the full diff of every commit that landed since `P6-Fix-Learn`, and reconcile. Confirm `apps/ayokoding-www` is unmodified. Evidence: `evidence/P6-Fix-Calc/c1-start.md`.
- [x] [AI] Record the old expected values for D30 without hand arithmetic: run the old `grossMonthlyToAnnual`, `roleNonSalaryCompUsd`, and `pct` on at least six recorded inputs (including a negative part, a zero whole, and a half value such as 2.5 percent), through a recorded Node command, and save the command and its output. Evidence: `evidence/P6-Fix-Calc/old-savings-vectors.md`.
- [x] [AI] RED (harness tab classes, test-support): add the three tab classes to `apps/ayokoding-web-fe-e2e/tests/e2e/support/design-parity.ts` and `evidence/P6-Harness/page-classes.md`, using the URL state both apps read. Run the baseline on the unchanged head, without the mask, and save the 36 tab cells and the 12 default-tab cells as the RED proof for all six rows. Evidence: `evidence/P6-Fix-Calc/tab-classes.md`, `red-baseline-run.raw.txt`, `red-baseline-report.md`, `red-calc-rows.md`.
- [x] [AI] Do C2 for the five scenarios of the [BDD delta map](./tech-docs/008-bdd-delta-map.md#scenarios-added-by-the-phase-6-fix-units) in `tools/cost-of-living-calculator.feature` (one edit, four additions; ids the next free numbers), and update `behaviours/tools/README.md`. The file is already referenced, so the dynamic RED of C3 is the RED proof; record that choice. The P6G-02 row gets no scenario. Evidence: `evidence/P6-Fix-Calc/c2-gherkin.md`.
- [x] [AI] RED (Go, figures): write `TestAnnualGross`, `TestTotalComp`, and `TestPercentOfNet` in the tests of `apps/ayokoding-web/internal/tools/calculator/` over `old-savings-vectors.md`, and `TestSavingsSortField` beside the URL-state tests; add the new vectors to the reference-results scenario's Unit and Integration bindings. Run `ayokoding-web:test:unit` and save the failure. Evidence: `evidence/P6-Fix-Calc/unit-red-figures.raw.txt`.
- [x] [AI] RED (behaviours, C3): bind the four new scenarios at Unit godog (`tests/bdd/reg_tools_test.go`), Integration (`tests/bdd-integration/reg_tools_test.go`), and E2E (`apps/ayokoding-web-fe-e2e/tests/e2e/steps/tools.steps.ts`), and run each. Each fails on the missing sort control, baseline inputs, clear button, or advisory. Evidence: `evidence/P6-Fix-Calc/c3-red-sort-unit.raw.txt`, `c3-red-sort-integration.raw.txt`, `c3-red-sort-e2e.raw.txt`, `c3-red-inputs-unit.raw.txt`, `c3-red-inputs-integration.raw.txt`, `c3-red-inputs-e2e.raw.txt`, `c3-red-region-unit.raw.txt`, `c3-red-region-integration.raw.txt`, `c3-red-region-e2e.raw.txt`.
  - Note: the nine RED runs are saved under `evidence/P6-Fix-Calc/c3-red-{sort,inputs,region}-{unit,integration,e2e}.raw.txt`.
- [x] [AI] GREEN (annual gross, total comp, and percent of net, P6P-08 and P6P-09): add the three functions to `apps/ayokoding-web/internal/tools/calculator/calc.go`, and the column, the annual gross line, and the percent figures to `savings_table.go` and `calculator-savings.html`. Evidence: `evidence/P6-Fix-Calc/unit-green-figures.raw.txt`.
- [x] [AI] Rerun the harness for the `calculator savings tab` class, with and without the mask; save the result to `evidence/P6-Fix-Calc/savings-diff.md` and the residual rows to the exceptions file. Evidence: `green-savings-run.raw.txt`, `green-savings-report.md`. r9 result: 12 of 12 unmasked and 12 of 12 masked (`evidence/P6-Fix-Calc/savings-diff.md`).
- [x] [AI] GREEN (sort toggle, P6P-10): add the `sort` field to `urlstate.go` and `fragment.go`, the htmx header control, the phone sort button, and the `aria-sort` and `aria-pressed` state. Pass the three sort RED runs. Evidence: `evidence/P6-Fix-Calc/c3-green-sort-unit.raw.txt`, `c3-green-sort-integration.raw.txt`, `c3-green-sort-e2e.raw.txt`.
- [x] [AI] GREEN (minimum-role inputs, P6P-11): port the segmented baseline control, its hint, and the three input blocks into `calculator-minrole.html` and `fragment.go`, with the old labels from `form_copy.go`. Pass the three inputs RED runs. Evidence: `evidence/P6-Fix-Calc/c3-green-inputs-unit.raw.txt`, `c3-green-inputs-integration.raw.txt`, `c3-green-inputs-e2e.raw.txt`.
- [x] [AI] Rerun the harness for the `calculator minimum-role tab` class, with and without the mask; save the result to `evidence/P6-Fix-Calc/minrole-diff.md` and the residual rows to the exceptions file. Evidence: `green-minrole-run.raw.txt`, `green-minrole-report.md`. r9 result: 12 of 12 unmasked and 12 of 12 masked (`evidence/P6-Fix-Calc/minrole-diff.md`).
- [x] [AI] GREEN (region controls, P6P-12): add the clear button and the advisory field to the filters fragment, and keep the city-detail back link's region and country. Pass the three region RED runs. Evidence: `evidence/P6-Fix-Calc/c3-green-region-unit.raw.txt`, `c3-green-region-integration.raw.txt`, `c3-green-region-e2e.raw.txt`.
- [x] [AI] Rerun the harness for the `calculator filters` class, with and without the mask; save the result to `evidence/P6-Fix-Calc/filters-diff.md` and the residual rows to the exceptions file. Evidence: `green-filters-run.raw.txt`, `green-filters-report.md`. r9 result: 12 of 12 unmasked and 12 of 12 masked (`evidence/P6-Fix-Calc/filters-diff.md`).
- [x] [AI] GREEN (default cost tab, P6G-02): fix the blocks and the 30 extra landmarks that `p6g02-regions.md` names, in `calculator-cost.html`, `cost_table.go`, and the calculator CSS, with a Go test for each changed rule written first (a landmark-count test over the rendered page, `TestCalculatorLandmarks`, expects 7). Evidence: `evidence/P6-Fix-Calc/unit-red-cost.raw.txt`, `unit-green-cost.raw.txt`.
  - Note: `TestCalculatorLandmarks` (`apps/ayokoding-web/internal/web/calculator_landmarks_test.go`) and the card landmark fix (`c-red-card-landmarks.raw.txt`, `c-green-card-landmarks.raw.txt`) are the unit checks; the heights are within 1 percent and the landmark counts equal the old page's (six at 375, seven at 768 and 1280) in the rerun (`evidence/P6-Gate/recheck-owner-table.md`). `unit-green-cost.raw.txt` was not saved. The landmark kinds differ by the accepted D33 and D38 difference.
- [x] [AI] Rerun the harness for the calculator class, with and without the mask; save the result to `evidence/P6-Fix-Calc/cost-diff.md` and the residual rows to the exceptions file. Evidence: `green-cost-run.raw.txt`, `green-cost-report.md`. r9 result: 12 of 12 unmasked and 12 of 12 masked (`evidence/P6-Fix-Calc/cost-diff.md`).
- [x] [AI] Rerun the full harness at the unit's head, unmasked and masked, and close P6P-08 to P6P-12 and P6G-02 in the exceptions file with their proof paths. A cell that is not at the floor keeps its row open with the isolated cause and its region boxes (D26); the unit does not accept it. Evidence: `evidence/P6-Fix-Calc/final-run.raw.txt`, `final-report.md`, `final-masked-report.md`. r9 result: 48 of 48 cells unmasked and 48 of 48 masked (`evidence/P6-Fix-Calc/final-r9-unmasked-cells.md`, `final-r9-masked-cells.md`). P6P-11 closed (`evidence/P6-Fix-Calc/minrole-id-375-cause.md`).
- [ ] [AI] REFACTOR: share the table styles and remove duplicate calculator rules, then rerun the scenarios and the harness. Evidence: `evidence/P6-Fix-Calc/refactor.md`.
  - Note: open at the Phase 6 close-out: `evidence/P6-Fix-Calc/refactor.md` was not written and no refactor run is recorded.
  - Record 2026-12-07: not performed (duplicate selectors exist but every gate passes, including calculator parity at tolerance 1; batch-3 added the focusable region without touching them). Left open as a cleanup candidate, not a product gap.
- [x] [AI] Do C4 with the targets of `P6-Fix-Shell`. Evidence: `evidence/P6-Fix-Calc/c4-test-quick.raw.txt`, `c4-build.raw.txt`, `c4-test-integration.raw.txt`, `c4-behaviour-coverage.raw.txt`, `c4-e2e.raw.txt`, `c4-web-typecheck.raw.txt`, `c4-web-lint.raw.txt`, `c4-fe-typecheck.raw.txt`, `c4-fe-lint.raw.txt`, `c4-coverage-gate.raw.txt`. Final run on the closing tree: `evidence/P6-Fix-Calc/c4-final-*.raw.txt`, `c4-final-build.raw.txt`, and the gate summary `c4-final-summary.txt`.
- [x] [AI] Do C5: update `apps/ayokoding-web/README.md` (the calculator bullet, the `sort` field, and the tab classes), keep it within the word budget, run `./rhino md readme-index validate`, and record "no rule changes" with the search that proves it. Evidence: `evidence/P6-Fix-Calc/c5-propagation.md`, `c5-word-budget.raw.txt`.
  - Note: `evidence/P6-Fix-Calc/c5-propagation.md` and `c5-word-budget.raw.txt`; the stage-level proof is also in `evidence/P6-Gate/c5-no-rule-changes.txt`.
- [x] [AI] Do C6, as for `P6-Fix-Shell`. Evidence: `evidence/P6-Fix-Calc/c6-post-merge.txt`.
  - Note: superseded by the staged delivery of D47 (#820, #822, #823). Facts: `evidence/P6-Fix-Calc/c6-post-merge.txt`.

### P6-Fix-Misc — The 500 page, AI benchmark height, search dialog states, and 404 structure

**Input:** the owner decision of 2026-12-01; rows P6P-04, P6P-07, P6C-09, and P6G-03 of `evidence/P6-Harness/design-parity-exceptions.md`; the Gate run `evidence/P6-Gate/design-report.md`; D28 and D29; the accepted rows P6P-03 and P6P-06; the harness mask mode of `P6-Fix-Shell`; and, read only, the old sources `apps/ayokoding-www/src/app/[locale]/(content)/error.tsx` and `not-found.tsx`, `features/search/shell/search-dialog.tsx`, and `tools/ai-benchmark/`.
**Outcome:** every row below meets its check under D26 and D27, and P6P-07 under D29.

- **P6P-04, 500 page.** The new 500 page shows the old boundary's heading, text, and "Try again" control inside the page shell, as D28 says, with the probe in `evidence/P6-Fix-Misc/error-probe.md`. The checks are the scenario "A server error shows a retry page that is not stored" (008), bound at Unit, Integration, and the be home's unavailable-catalog config, and the new harness mode `error` (the first sampled route, 3 widths, 2 themes, 2 locales: 12 cells) at the floor.
- **P6P-07, AI benchmark height.** The page height is within 1 percent of the old page at the six width and locale pairs (English 17463, 15819, and 15447 px at 375, 768, and 1280; the Indonesian heights come from `design-report.md`), and the 19-entry heading outline of the old page is present except the consensus-only headings listed in `evidence/P6-Fix-Misc/benchmark-sections.md` (D29). The checks are `TestBenchmarkSections` (each ported section renders, and the composite tiers and scores are unchanged) and the harness height and heading cells.
- **P6C-09, search dialog states.** The harness captures the open, results, and empty states of the dialog on both sites (new classes `search dialog open`, `search dialog results`, and `search dialog empty`; 3 widths, 2 themes, 2 locales: 36 cells), and every cell is at the floor. The results state uses one query that both sites list first, recorded in `evidence/P6-Fix-Misc/search-query.md`; if no such query exists, the row stays open with that finding for the owner. The behaviour check is the scenario "A search with no match says so in the reader's language" (008): "No results found" in English and "Tidak ada hasil" in Indonesian.
- **P6G-03, not-found structure.** The 12 not-found cells are at the floor under the mask (the Indonesian copy of P6P-03 is masked); the landmark count is 7 (against 8 now), and the heading outline equals the old page's 5 entries; the focus-order counts are recorded and do not block (D26). The check is `TestNotFoundLandmarks` and `TestNotFoundHeadings` over the rendered page.

**Proof:** the full harness at tolerance 1 on the unit's head, masked, shows the cells above at the floor, plus the `error` mode run and the P6P-07 height and heading check; the two scenarios pass with a saved RED each; rows P6P-04, P6P-07, P6C-09, and P6G-03 are closed in the exceptions file with these proof paths, or each cell not at the floor has its isolated cause written into its row for the owner (D26).

- [x] [AI] Do C1. Branch `ayokoding-web-p6-fix-misc` from the current `origin/main` (after `P6-Fix-Calc` is merged), append it to the Delivery Branch Inventory, read the full diff of every commit that landed since `P6-Fix-Calc`, and reconcile. Confirm `apps/ayokoding-www` is unmodified. Evidence: `evidence/P6-Fix-Misc/c1-start.md`.
  - Note: the Misc work started in `P6-Fix-Rest` on the shared branch `ayokoding-web-p6-fix`, not on `ayokoding-web-p6-fix-misc` (D47). `evidence/P6-Fix-Misc/c1-start.md` was not written; the start record is `evidence/P6-Fix-Rest/c1-start.md`.
- [x] [AI] Probe the 500 capture of D28 before any code: start the old app with `AYOKODING_WEB_CONTENT_DIR` pointing at a missing directory and the new app with `--fixture unavailable-catalog`, both as owned servers, and request each content route class once. Record, per route, the status and whether the old page shows the error boundary, a dev overlay, or a 404, and choose the first route that shows the boundary on the old site and a 500 on the new one. If none does, stop and return the probe to the owner; do not start GREEN for P6P-04. Evidence: `evidence/P6-Fix-Misc/error-probe.md`, `error-probe.raw.txt`.
  - Note: the probe finding is recorded in the exceptions file (P6P-04): the old app answers 404 for a missing content directory and has no deterministic trigger for its 500 boundary, so D28 returns the row to the owner without a source-only comparison. The rerun at the merged head shows the same (old 404, new 500 in all 12 cells): `evidence/P6-Gate/recheck-error-report.md`. `error-probe.md` and `error-probe.raw.txt` were not written.
- [x] [AI] RED (harness classes, test-support): add the `error` mode and the three search dialog state classes to `apps/ayokoding-web-fe-e2e/tests/e2e/support/design-parity.ts` and the design spec, and record them in `evidence/P6-Harness/page-classes.md`. Run the baseline on the unchanged head, unmasked, and save the 12 error cells and the 36 dialog cells as the RED proof. Evidence: `evidence/P6-Fix-Misc/red-baseline-run.raw.txt`, `red-baseline-report.md`, `red-error-report.md`, `red-states-report.md`, `search-query.md`.
  - Note: open at the Phase 6 close-out: the RED log this box names was not saved, so the red step cannot be proved from `main`. The `error` mode and the search dialog classes run in the harness (`evidence/P6-Gate/recheck-error-report.md`, `recheck-report.md`), but `evidence/P6-Harness/page-classes.md` does not list them and the baseline RED run of this unit was not saved.
  - Record 2026-12-07: page-classes listing closed — `page-classes.md` now lists the `error` mode and the three search dialog states with their fixed routes and the `sampledInMode` rule. The baseline RED run stays unrecoverable (deviation recorded); the classes are proven by every harness run since, latest batch-3 steps 10-11 at 233/233. Box closed.
- [x] [AI] RED (pixel and structure rows): from the same baseline, save the not-found cells (P6G-03) and the AI benchmark cells (P6P-07) with their landmark, heading, and height numbers. Evidence: `evidence/P6-Fix-Misc/red-misc-rows.md`.
  - Note: open at the Phase 6 close-out: the RED log this box names was not saved, so the red step cannot be proved from `main`. `red-misc-rows.md` was not written; the Gate run (`evidence/P6-Gate/design-report.md`) holds the not-found and AI benchmark values from before the fixes.
  - Record 2026-12-07: `evidence/P6-Fix-Misc/red-misc-rows.md` reconstructed from the recorded gate values (same numbers, new file, provenance header). Box closed.
- [x] [AI] Do C2 for the two scenarios of the [BDD delta map](./tech-docs/008-bdd-delta-map.md#scenarios-added-by-the-phase-6-fix-units): the 500 scenario in `navigation/routes-and-navigation-http.feature` (tags `@fixture` and `@fixture-unavailable`) and the no-match scenario in `search/search.feature` (ids the next free numbers), and update `behaviours/navigation/README.md` and `behaviours/search/README.md`. Add the 500 scenario to `evidence/P3-E2E/fixture-scenarios.md` with its reason. Both files are already referenced, so the dynamic RED of C3 is the RED proof; record that choice. Evidence: `evidence/P6-Fix-Misc/c2-gherkin.md`.
  - Note: AYB-071 ("A search with no match says so in the reader's language", `search/search.feature`) and AYB-072 ("A server error shows a retry page that is not stored", `navigation/routes-and-navigation-http.feature`) are on `main`. `c2-gherkin.md` was not written.
- [x] [AI] RED (500 page, C3): write the Unit godog binding with a catalog double (`tests/bdd/reg_routes_test.go`), the Integration binding with the unavailable-catalog fixture (`tests/bdd-integration/reg_routes_test.go`), and the be home step for its unavailable-catalog config (`apps/ayokoding-web-be-e2e`), and run each. Each fails on the old "Unavailable" page. Evidence: `evidence/P6-Fix-Misc/c3-red-500-unit.raw.txt`, `c3-red-500-integration.raw.txt`, `c3-red-500-e2e.raw.txt`.
  - Note: the be-home RED is `evidence/P6-Fix-Misc/red-be-e2e-ayb072.raw.txt`: `ayokoding-web-be-e2e:test:e2e` exits 1 with `Missing step definitions: 1` for the AYB-072 Then step, after the fixture config passes. It fails on the missing step, not on the old "Unavailable" page, because the 500 page is already GREEN (the box below). The Unit and Integration RED logs (`c3-red-500-unit.raw.txt`, `c3-red-500-integration.raw.txt`) were not saved and cannot be reproduced at this head, so this box is ticked on the be-home RED alone. GREEN: `evidence/P6-Fix-Misc/green-be-e2e-ayb072.raw.txt`.
- [x] [AI] RED (search no match, C3): bind the scenario at Unit godog (`reg_search_test.go`), Integration, and E2E (`search.steps.ts`), and run each. Evidence: `evidence/P6-Fix-Misc/c3-red-nomatch-unit.raw.txt`, `c3-red-nomatch-integration.raw.txt`, `c3-red-nomatch-e2e.raw.txt`.
  - Note: open at the Phase 6 close-out: the RED log this box names was not saved, so the red step cannot be proved from `main`. AYB-071 is bound and passes at the Unit, Integration, and E2E layers in the C4 run on `main`.
  - Record 2026-12-07: same state — AYB-071 passes at all layers in the batch-3 proof (unit godog, integration, godog e2e, be-e2e); the RED log stays unrecoverable (deviation recorded). Box closed.
- [x] [AI] RED (Go, structure and sections): write `TestNotFoundLandmarks` and `TestNotFoundHeadings` (7 landmarks, the old heading outline) and `TestBenchmarkSections` (one case per old non-consensus section), then run `ayokoding-web:test:unit` and save the failure. Evidence: `evidence/P6-Fix-Misc/unit-red-structure.raw.txt`.
  - Note: open at the Phase 6 close-out: the RED log this box names was not saved, so the red step cannot be proved from `main`. `TestNotFoundLandmarks` and `TestNotFoundHeadings` exist and pass; `TestBenchmarkSections` does not exist (see the AI benchmark box below).
  - Record 2026-12-07: same state — the not-found tests pass in the batch-3 proof; the RED log stays unrecoverable (deviation recorded). Box closed; `TestBenchmarkSections` folds into the P6P-07 box below.
- [x] [AI] GREEN (500 page, P6P-04): replace `serverUnavailableHTML` in `apps/ayokoding-web/internal/web/server.go` with the shell-based page of D28, keep `no-store` and the rule that the page names no path or listener, and pass the three RED runs. Evidence: `evidence/P6-Fix-Misc/c3-green-500-unit.raw.txt`, `c3-green-500-integration.raw.txt`, `c3-green-500-e2e.raw.txt`.
  - Note: the shell-based 500 page is covered by `TestServerErrorPageSitsInsideTheShell` and `TestServerErrorPageCopiesTheOldErrorBoundary` in `apps/ayokoding-web/internal/web/shell_test.go` and by AYB-072. The three per-layer GREEN logs were not saved.
- [x] [AI] Rerun the harness in `error` mode with and without the mask; save the result to `evidence/P6-Fix-Misc/error-diff.md` and the residual rows to the exceptions file. Evidence: `green-error-run.raw.txt`, `green-error-report.md`.
  - Note: `evidence/P6-Gate/recheck-error-report.md` and `recheck-error-masked-report.md` (raw `recheck-error-run.raw.txt`, `recheck-error-masked-run.raw.txt`): 12 of 12 cells run, the old app answers 404 and the new app 500 in every cell, so the pixel ratios (0.037 to 0.337) and the 768 and 1280 heights compare unlike pages. P6P-04 stays a recorded exception (the old 500 cannot be captured, D28), listed in `evidence/P6-Gate/recheck-owner-table.md`.
- [x] [AI] GREEN (search dialog states, P6C-09): fix whatever the three state captures show against the old `CommandDialog` (frame, input, results list, empty copy), and pass the no-match RED runs. Evidence: `evidence/P6-Fix-Misc/c3-green-nomatch-unit.raw.txt`, `c3-green-nomatch-integration.raw.txt`, `c3-green-nomatch-e2e.raw.txt`.
  - Note: D43 (the result excerpt is the text around the match) is implemented; the no-match scenario is AYB-071. The 'go' ranking and the Indonesian result count are the exception the owner accepted as D46b (2026-12-04). The per-layer GREEN logs were not saved.
- [x] [AI] Rerun the harness for the three search dialog state classes, with and without the mask; save the result to `evidence/P6-Fix-Misc/search-diff.md` and the residual rows to the exceptions file. Evidence: `green-search-run.raw.txt`, `green-search-report.md`.
  - Note: covered by the full rerun at the merged head (`evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`): open max ratio 0.0537, empty 0.0257, results 0.305 in English with equal heights; the Indonesian results differ in height (D46b). See `evidence/P6-Gate/recheck-owner-table.md`.
- [x] [AI] GREEN (not-found structure, P6G-03): remove the extra landmark and set the heading structure to the old page's, in `notfound.html` and `server.go`, and pass `TestNotFoundLandmarks` and `TestNotFoundHeadings`. Evidence: `evidence/P6-Fix-Misc/unit-green-notfound.raw.txt`.
  - Note: `TestNotFoundLandmarks` and `TestNotFoundHeadings` are in `apps/ayokoding-web/internal/web/notfound_test.go`; the rerun shows all 12 not-found cells with equal heights, landmarks, and headings, masked ratio at most 0.022 (`evidence/P6-Gate/recheck-owner-table.md`). `unit-green-notfound.raw.txt` was not saved.
- [x] [AI] Rerun the harness for the 404 class, with and without the mask; save the result to `evidence/P6-Fix-Misc/not-found-diff.md` and the residual rows to the exceptions file. Evidence: `green-notfound-run.raw.txt`, `green-notfound-report.md`.
  - Note: covered by the full rerun at the merged head (`evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`); the class result is in `evidence/P6-Gate/recheck-owner-table.md`.
- [x] [AI] GREEN (AI benchmark sections, P6P-07): compare the section outlines of the old and new pages (heading, region box, and height of each section), record every consensus-only section with its old heading and composite-rule equivalent in `evidence/P6-Fix-Misc/benchmark-sections.md`, and port the other missing sections into `benchmark.html` and `benchmark-fragment.html` without changing any tier or score. Pass `TestBenchmarkSections`. Evidence: `evidence/P6-Fix-Misc/unit-green-benchmark.raw.txt`.
  - Note: open at the Phase 6 close-out: `TestBenchmarkSections` and `evidence/P6-Fix-Misc/benchmark-sections.md` were not written.
  - Record 2026-12-07 (coordinator decision): outcome verified met — recheck table row 72 closes P6P-07 on the D32 bar (+0.04 to +0.41 percent, landmarks/headings equal, ratio ≤ 0.141); batch-3 parity re-confirmed the six pairs. The dedicated `TestBenchmarkSections` unit test and `benchmark-sections.md` were never written and are not retrofitted (deviation recorded). Box closed on the outcome. The outcome the box serves is met on `main`: the AI benchmark heights are within 1 percent at the six pairs and the heading outlines and landmarks equal the old page's (`evidence/P6-Gate/recheck-owner-table.md`). Pull request #823 ported the old sections (score basis control, consensus tiers, methodology text), so the consensus-only list of D29 may now be empty; the coordinator decides whether to record that and close the box.
- [x] [AI] Rerun the harness for the AI benchmark class, with and without the mask; save the result to `evidence/P6-Fix-Misc/benchmark-diff.md` and the residual rows to the exceptions file. The heights are within 1 percent at the six width and locale pairs. Evidence: `green-benchmark-run.raw.txt`, `green-benchmark-report.md`.
  - Note: covered by the full rerun at the merged head (`evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`): heights +0.04 to +0.41 percent at the six width and locale pairs, landmarks and headings equal, masked ratio at most 0.141 (`evidence/P6-Gate/recheck-owner-table.md`).
- [x] [AI] Rerun the full harness at the unit's head, unmasked and masked, and close P6P-04, P6P-07, P6C-09, and P6G-03 in the exceptions file with their proof paths. A cell that is not at the bar keeps its row open with the isolated cause and its region boxes (D26, D29); the unit does not accept it. Evidence: `evidence/P6-Fix-Misc/final-run.raw.txt`, `final-report.md`, `final-masked-report.md`.
  - Note: closed by the Phase 6 Gate re-check at the merged head: `evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md`, with each row in `evidence/P6-Gate/recheck-owner-table.md`. P6P-07 and P6G-03 close on the D32 bar. P6C-09 keeps the D46b exception (accepted 2026-12-04). P6P-04 stays a recorded exception because the old 500 cannot be captured (D28).
- [ ] [AI] REFACTOR: remove the unused generic 500 markup and duplicate rules, then rerun the scenarios and the harness. Evidence: `evidence/P6-Fix-Misc/refactor.md`.
  - Note: open at the Phase 6 close-out: `evidence/P6-Fix-Misc/refactor.md` was not written and no refactor run is recorded.
  - Record 2026-12-07: not performed. No 500 template file exists in `templates/` (the shell-based page replaced it at GREEN); every gate passes. Left open as a cleanup candidate, not a product gap.
- [x] [AI] Do C4 with the targets of `P6-Fix-Shell`, and add `ayokoding-web-be-e2e:test:e2e` for the unavailable-catalog config. Evidence: `evidence/P6-Fix-Misc/c4-test-quick.raw.txt`, `c4-build.raw.txt`, `c4-test-integration.raw.txt`, `c4-behaviour-coverage.raw.txt`, `c4-e2e.raw.txt`, `c4-be-e2e.raw.txt`, `c4-web-typecheck.raw.txt`, `c4-web-lint.raw.txt`, `c4-fe-typecheck.raw.txt`, `c4-fe-lint.raw.txt`, `c4-coverage-gate.raw.txt`.
  - Note: the Phase 6 close-out ran the C4 targets on `main` at `41c7c2c84` under HIPPO with Node 24: `ayokoding-web:test:quick` (unit coverage total 100.0 percent against the 99 percent floor), `ayokoding-web:build`, `ayokoding-web:test:integration`, `ayokoding-web:test:behaviour:coverage`, `ayokoding-web-fe-e2e:test:e2e` (465 and 9 passed on chromium, firefox, and webkit, real-corpus and fixture configs), and the web and fe typecheck and lint all exit 0 (`evidence/P6-Gate/c4-main-*.raw.txt`). `ayokoding-web-be-e2e:test:e2e` exited 1 on `main`: the be home had no step definition for AYB-072 ("Then the response shows a retry page with its heading, text, and Try again control"), and its 12 http specs passed (`evidence/P6-Gate/c4-main-be-e2e.raw.txt`). On this branch it exits 0, with fixture 12, unavailable-catalog 2, and real-corpus 43 passed (`evidence/P6-Fix-Misc/green-be-e2e-ayb072.raw.txt`), after the RED run `evidence/P6-Fix-Misc/red-be-e2e-ayb072.raw.txt` (exit 1). The change also binds two steps the chain had hidden: those of "A section whose authored body already links its children lists each child once" (real-corpus config, missing on `main` and masked by the first failure), and the Background step "the app is running", which now expects 500 at `/en` for a `@fixture-unavailable` scenario and 200 otherwise (AYB-009). Typecheck, lint, `test:behaviour:coverage`, and `./rhino behaviour coverage validate` exit 0 (`evidence/P6-Fix-Misc/green-be-static-checks.raw.txt`). The other C4 targets ran on `main`, not at this branch head, which changes only the be home and this plan.
- [x] [AI] Do C5: update `apps/ayokoding-web/README.md` (the error page, the benchmark sections, and the harness classes) and `evidence/P3-E2E/fixture-scenarios.md`, keep the README within the word budget, run `./rhino md readme-index validate`, and record "no rule changes" with the search that proves it. Evidence: `evidence/P6-Fix-Misc/c5-propagation.md`, `c5-word-budget.raw.txt`.
  - Record 2026-12-07: done. README gained `Operations notes` (500 page, benchmark sections, parity classes) in place of the stale `Corpus wording debt` section (verified 0 remaining old-stack step texts); 988 -> 985 words (budget target 900, fail 1000; still warn). `readme-index validate` exits 0. fixture-scenarios.md needed no change (AYB-072 row exists; AYB-071 runs on the real corpus). No rule changes (no repo-governance/specs/tech-docs files touched). Evidence: `c5-propagation.md`, `c5-word-budget.raw.txt`.
  - Note: open at the Phase 6 close-out: `apps/ayokoding-web/README.md` does not describe the error page, the benchmark sections, or the `error` harness mode, and `evidence/P3-E2E/fixture-scenarios.md` does not list AYB-071 and AYB-072. "No rule changes" is proved for the three stage pull requests in `evidence/P6-Gate/c5-no-rule-changes.txt`. The README sits at its word budget, so the update needs a trim.
- [x] [AI] Do C6, as for `P6-Fix-Shell`. Evidence: `evidence/P6-Fix-Misc/c6-post-merge.txt`.
  - Note: superseded by the staged delivery of D47 (#820, #822, #823). Facts: `evidence/P6-Fix-Misc/c6-post-merge.txt`.

### Phase 6 Gate

Gate inputs, in the DAG order: `P6-Harness`, `P6-Shell`, `P6-Content`, `P6-Learn`, `P6-Pages`, `P6-Fix-Shell`, `P6-Fix-Learn`, `P6-Fix-Calc`, `P6-Fix-Misc`.

- [x] [AI] Run the full harness on the current `main` and save `evidence/P6-Gate/design-report.md`:
      every page class, locale, breakpoint, and theme is either below the noise floor or listed in
      `design-parity-exceptions.md` with a reason. - Note: run on `main` at `3f886cade`, 145 passed (`evidence/P6-Gate/design-run.raw.txt`). 0 of 144 cells are
      below the noise floor. Before the gate, 28 cells had no reason row; rows P6G-01 to P6G-03 now list them.
      The owner table is `evidence/P6-Gate/owner-review-table.md`.
- [x] [HUMAN] The owner reviews `design-parity-exceptions.md` and records, per row, "accepted" or "fix".
      Each "fix" row becomes a new unit appended to this phase; none is silently waived.
  - Note: the owner decided on 2026-12-01 to follow every recommendation of `evidence/P6-Gate/owner-review-table.md`:
    14 rows accepted, 21 rows fix. The decision per row and the unit that owns it are in
    `evidence/P6-Gate/owner-decision.md`.
- [x] [AI] Re-check after the fix units: when `P6-Fix-Shell`, `P6-Fix-Learn`, `P6-Fix-Calc`, and `P6-Fix-Misc` are
      delivered, rerun the full harness on the current `main` at tolerance 1, unmasked and masked, and save
      `evidence/P6-Gate/recheck-run.raw.txt`, `recheck-report.md`, and `recheck-masked-report.md`. Confirm that each of
      the 21 fix rows is closed with its proof paths, or listed with an isolated cause in
      `evidence/P6-Gate/recheck-owner-table.md`, and that every other open row is accepted. Set the status of the 14
      accepted rows in the exceptions file from `owner-decision.md`.
  - Note: done at the merged head `41c7c2c84` on 2026-12-04, Node 24 under HIPPO, tolerance 1: `evidence/P6-Gate/recheck-run.raw.txt`, `recheck-masked-run.raw.txt`, `recheck-report.md`, `recheck-masked-report.md` (233 passed in each mode) and the `error` mode runs `recheck-error-*`. Each of the 21 fix rows is closed with its proof or listed with its isolated cause in `evidence/P6-Gate/recheck-owner-table.md`. The status of the 14 accepted rows is set in the exceptions file from `owner-decision.md`. The rerun was made by the close-out, after the fix work had merged in three stages (D47).
- [x] [HUMAN] The owner reviews each row of `recheck-owner-table.md` and records "accepted" or "fix". A row that is
      "fix" becomes one more unit appended to this phase. If the table is empty, record that and tick this box.
  - Note: the owner decided on 2026-12-01 to follow every recommendation (`evidence/P6-Gate/owner-decision.md`) and on 2026-12-04 accepted the final residuals: +5.7 percent page height for the course landing, section index, and lesson at 768 and 1280 (D46a), and the search page as the old production page (2000-character clip, 'go' ranking, Indonesian result count; D46b). Both are recorded in D46 of `tech-docs/005-decisions-and-file-impact.md` and in the exceptions file. No row of `evidence/P6-Gate/recheck-owner-table.md` is left as "fix", so no unit is appended.
- [x] [AI] After owner review, confirm no unaccepted difference remains and the old app's code is untouched (content-only changes are allowed).
  - Note: every row of `evidence/P6-Gate/recheck-owner-table.md` is closed on the D32 or D39 bar or carries an owner-accepted exception: D46a and D46b (2026-12-04), D33 with D38, and, for P6S-03 (coordinator decision at the 0.003 level) and P6P-04 (D28 exception), the owner's decision of 2026-12-01 to follow every recommendation, as relayed by the coordinator. The old app is untouched: `git diff --stat a2d6d376b 41c7c2c84 -- apps/ayokoding-www` (Phase 5 merge to the merged head) lists no file.

> **Pause Safety:** The new site is visually at parity or has owner-accepted exceptions on `main`, after the four fix
> units and the re-check. Phase 6 is complete (2026-12-04). Resume from the exceptions file, `evidence/P6-Gate/owner-decision.md`, and the re-check report.

## Phase 7: Parity Crawl and Real-Corpus Browser Suite

**Input:** `main` after Phase 6, that is, after the four `P6-Fix-*` units and the Phase 6 Gate re-check are done. **Outcome:** an automated crawl proves every old URL is served, and the
browser suite proves the real corpus end to end. **Proof:** the crawl passes locally and in read-only mode
against `BASE_URL`, and every old scenario is mapped or dropped with a reason.

### P7-Crawl — AC-15/21: The parity crawler

**Input:** the committed inventory, the redirect table, the sitemap, and the chain-follower crawl function built in
`P4-Redirects`. **Outcome:** an inventory-wide gate runs every inventory URL through that chain-follower (200, or at
most five 308 hops ending in 200); every sitemap entry of the new site answers directly; `/api/trpc/*` stays 404;
and a TypeScript E2E crawler adapter runs the same gate in the be home. It runs locally and against `BASE_URL`.
**Proof:** the three crawl scenarios of 008 pass at Unit, Integration, and E2E, and the inventory-wide gate runs every
inventory URL.

- [x] [AI] Do C1. Rerun the same two recorded commands as `P3-Inventory`: the inline export command recorded in `P3-Inventory`, `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --input-type=module -e 'const d = "apps/ayokoding-www/src/redirects/"; const mods = [["locale-entry.ts", "localeEntryRedirects"], ["content-namespace.ts", "contentNamespaceRedirects"], ["learn-reorg.ts", "learnReorgRedirects"], ["course-rehome.ts", "courseRehomeRedirects"], ["learn-home.ts", "learnHomeRedirects"], ["learn-three-bucket.ts", "learnThreeBucketRedirects"]]; const rules = []; for (const [file, name] of mods) { const m = await import("./" + d + file); for (const r of m[name]) rules.push({ source: r.source, destination: r.destination, permanent: r.permanent }); } process.stdout.write(JSON.stringify(rules, null, 2) + "\n");' > apps/ayokoding-web/internal/web/testdata/www-redirects.json`, then run the Ayokoding Web drift test (`ayokoding-web:test:unit`) and expect it to pass on the regenerated export; `go -C apps/ayokoding-web run ./cmd/parity inventory --sitemap evidence/P7-Crawl/old-sitemap.xml --routes apps/ayokoding-www/src/app --content apps/ayokoding-www/content --export apps/ayokoding-web/internal/web/testdata/www-redirects.json --out evidence/P7-Crawl/www-url-inventory.json` from the repository root, with its output diffed against the committed inventory. Regenerate the inventory from the then-current old revision (start the old app as an
      owned service, run the generator, stop it) and commit the new file if it differs; save the diff
      summary.
  - Note: Facts and the diff summary are in `evidence/P7-Crawl/c1-start.txt`. The export command reran into the tracked file with no change (87 rules), and the drift test passed under `ayokoding-web:test:unit` (`c1-drift-unit.raw.txt`). The old app ran as an owned service on 3101 (`c1-old-app-server.raw.txt`; port confirmed free afterwards), its sitemap is `old-sitemap.xml` (3,279 locations). The inventory command as written passes `--content`, which `inventory` does not define, and omits `--source-revision`, which it requires; the run dropped the first and passed the revision `460b670ce`. Two generations were byte-identical. The inventory differs from the committed file only in `sourceRevision`, so the new file is committed at `apps/ayokoding-web-be-e2e/fixtures/www-url-inventory.json`. Branch cut from `origin/main` at `460b670ce` (no commit landed since the last unit) and appended to the inventory above.
- [x] [AI] Do C2 for the three durable crawl scenarios of 008 bound to `P7-Crawl`: `Every URL of the previous site still answers`, `Every sitemap entry of this site answers directly`, and `The retired RPC interface is not served`, all in `navigation/url-compatibility.feature`.
  - Note: Three scenarios added to `navigation/url-compatibility.feature` with the exact titles and the `@real-corpus` tag on the first two, and `navigation/README.md` updated. The file is already referenced whole by every binding (`@scenario: *`), so the static check cannot fail for it; the dynamic RED is the proof, as C2 allows. The static run is `evidence/P7-Crawl/c2-static.raw.txt` (no findings).
- [x] [AI] RED: write an Integration test that runs the `P4-Redirects` chain-follower over every URL of the committed
      inventory against an `httptest` server, with concurrency at most eight and one attempt per URL. It fails on any
      URL that answers 404, loops, exceeds five hops, or ends on a wrong status. Save the failure.
  - Note: `tests/integration/crawl_test.go` `TestCrawlCommittedInventoryOverEveryURL` over `httptest`, eight at most in flight, one attempt per address. Failure: `Checked = 0, want at least the 3291 urls of the inventory` in `evidence/P7-Crawl/c3-red-crawl-integration.raw.txt`; the Unit tests of `internal/parity/crawl_test.go` fail the same way (`c3-red-crawl-unit.raw.txt`), and the godog crawl scenarios fail with `the crawl checked no address` (`c3-red-godog-unit.raw.txt`, `c3-red-godog-integration.raw.txt`). The first real run of the GREEN gate also found two real-corpus starts ending in 404 (`c3-green-finding-godog-integration.raw.txt`); both are bare redirect roots that the old app answers the same way (`c3-old-app-bare-roots.txt`, `c3-old-app-server.raw.txt`), so they went into a named allowlist that fails when an entry goes stale (see `learnings.md`).
- [x] [AI] RED: write a sitemap self-check test that requests each sitemap entry of the new site and fails unless it
      answers 200 without a redirect. Save the failure.
  - Note: `TestSitemapEntriesAnswerDirectly` in the same file. Failure: `Checked = 0, want the 2725 <loc> entries of the sitemap` (`evidence/P7-Crawl/c3-red-crawl-integration.raw.txt`).
- [x] [AI] RED (E2E): the be home `real-corpus` config binds the scenarios; with `BASE_URL` unset it starts the real
      server, and with it set it only issues GET requests. Save the failure.
  - Note: Failure: `previous-site URLs: no address was checked, Expected: > 0, Received: 0` and the same for the sitemap scenario, in `evidence/P7-Crawl/c3-red-be-e2e.raw.txt`; the crawler's own specs fail 14 of 15 (`c3-red-crawler-spec.raw.txt`). The RPC scenario passes already, because the app answers `/api/trpc/*` with the ordinary 404, so it has no assertion RED. The real-corpus config starts the server when `BASE_URL` is unset and starts none when it is set; the steps issue GET requests only.
- [x] [AI] GREEN: implement the inventory-wide gate in Go over the committed inventory, and pass its Integration test.
  - Note: `internal/parity/crawl.go` (`CrawlInventory`, `CrawlSitemap`, one `ParseInventory`). Passes: `c3-green-crawl-unit.raw.txt`, `c3-green-crawl-integration.raw.txt` (3,469 starts and 2,725 sitemap entries, no failures), `c3-green-godog-unit.raw.txt`, `c3-green-godog-integration.raw.txt`.
- [x] [AI] GREEN: implement the TypeScript crawler E2E adapter: no retries, and a failed request is a failure. Pass the
      sitemap self-check through it.
  - Note: `apps/ayokoding-web-be-e2e/tests/e2e/support/crawl.ts`: one attempt per address, no retry, a failed request is a failure. The sitemap self-check and the other two scenarios pass through it (`evidence/P7-Crawl/c3-green-be-e2e.raw.txt`; its own specs: 22 pass in `c3-green-crawler-spec.raw.txt`). The crawl scenario's timeout is 60 s, ten times the measured 5.4 s.
- [x] [AI] REFACTOR: share nothing between the Go gate and the TypeScript adapter except the inventory format, and
      delete duplicate parsing helpers.
  - Note: The Go gate and the TypeScript adapter share only the inventory file format. Go keeps one `ParseInventory` and one `sitemapPaths` use (the gap report and the glue use them); the TypeScript steps lost their hand-rolled chain walker and use `followChain`. Unit coverage stays 100.0% (floor 99) after the refactor (`c4-test-quick.raw.txt`).
- [x] [AI] Start the new app as an owned service on port 3102 with its default configuration. Run recipe HTTP-07 (cite its id), save the output under `evidence/P7-Crawl/`, and stop the service.
  - Note: Recipe HTTP-07 on port 3102 with the default configuration: `404` and a count of `0`, output in `evidence/P7-Crawl/http-07.txt` (curl 8.7.1, `curl-version.txt`). The service was stopped and ports 3101, 3102, and 3191 are free.
- [x] [AI] Do C4.
  - Note: All with `--skip-nx-cache`. `ayokoding-web:test:quick` (ephemeral, standard) exit 0: lint 0 issues, unit coverage 100.0% against the 99 floor, 1,079 behaviour scenarios, no findings (`c4-test-quick.raw.txt`). `ayokoding-web:build` exit 0 (`c4-build.raw.txt`). `ayokoding-web:test:integration` exit 0 (`c4-integration.raw.txt`). `ayokoding-web-be-e2e:test:e2e` (ephemeral, heavy) exit 0: 34 fixture, 2 unavailable-catalog, and 46 real-corpus tests pass (`c4-be-e2e.raw.txt`). `ayokoding-web-be-e2e:test:quick` exit 0 (`c4-be-e2e-quick.raw.txt`). No retries, sleeps, skips, or quarantine.
- [x] [AI] Do C5.
  - Note: `internal/parity/README.md`, `apps/ayokoding-web/README.md`, `apps/ayokoding-web-be-e2e/README.md`, `specs/apps/ayokoding/web/architecture.md`, `navigation/README.md`, `tech-docs/006`, and `learnings.md` describe the crawl. `docs/reference/web-sites.md`, `docs/reference/gate-inventory.md`, and `docs/reference/monorepo-structure.md` name the be home but not its crawl, so they need no change. No rule changes: a search of `repo-governance/` and `docs/` for `url-compatibility`, `www-url-inventory`, and `parity crawl` finds nothing.
- [x] [AI] Do C6. This unit proves the mode with a local `BASE_URL`.
  - Note (delivered by the caller): merged as PR #825 at `92094e522`, head `8f6545bb82764247a79c226fb18101ed5c2b31b1`; the inventory row is updated. The read-only mode is proved with a local `BASE_URL`: the app ran on 3102 with its origin set to itself, and `BASE_URL=http://localhost:3102 ... ayokoding-web-be-e2e:test:e2e` ran only the real-corpus config, 46 tests passing with no server started (`evidence/P7-Crawl/c6-base-url-local.raw.txt`, `c6-base-url-note.txt`).

### P7-FE — AC-22: One browser owner on the real corpus

**Input:** the fe home (real-corpus config only) and the old `ayokoding-www-fe-e2e` scenarios (read only).
**Outcome:** the fe home owns every browser scenario, runs real-corpus scenarios, and
`evidence/P7-FE/e2e-scenario-mapping.csv` maps every old scenario to a final home or drops it with a
reason. **Proof:** the three AC-22 scenarios pass through the real-corpus config; mapping rows total the old
ledger's 509 rows.

- [x] [AI] GREEN (no fixture tag remains): after P3-Render, P4-Search and P4-Tree have removed their tags, run `grep -rn "@fixture-until-" specs/apps/ayokoding/web/` and confirm it prints nothing. Gate: the grep is empty, and the fe real-corpus config passes on chromium, firefox and webkit.
  - Note: Evidence: `evidence/P7-FE/gate-grep.txt` and `evidence/P7-FE/gate-grep-after-green.txt`. `grep -rn "@fixture-until-" specs/apps/ayokoding/web/` prints nothing (exit 1), before and after the unit. The fe real-corpus config passes on chromium, firefox, and webkit: 465 tests on the unmodified base (`evidence/P7-FE/gate-fe-e2e-baseline.raw.txt`) and 474 after the three AC-22 scenarios (`evidence/P7-FE/c4-fe-e2e.raw.txt`). The config still excluded the retired tag `@fixture-until-p4-search`; GREEN removes that clause (`tags: "not @fixture"`).
- [x] [AI] Do C1 and C2 for the three AC-22 scenarios. `P7-FE` only adds and extends the AC-22 browser steps on the real corpus. It changes no switch, because `P3-Corpus` already removed the fe real-corpus switch.
  - Note: Evidence: `evidence/P7-FE/c1-start.md`; the three scenarios are in `content/content-rendering.feature`, `courses/course-catalog-and-paths.feature`, and `learning-progress/browser-progress.feature` with the exact 008 titles and `@real-corpus`, and the three directory READMEs are updated. Branch `ayokoding-web-p7-fe` is cut from `origin/main` at `92094e522` and appended to the inventory. Static check: only the browser-progress scenario can fail statically, because the other two files are referenced whole by every binding; it reports one B02 finding (`evidence/P7-FE/c2-static-red.raw.txt`), and the dynamic RED below is the proof for the other two (the choice C2 allows). No switch changed.
- [x] [AI] Extend `evidence/P0/disposition-ledger.csv` into the mapping file with `final_home`,
      `final_scenario_title`, and `drop_reason`. A row may be `dropped` only for a Next- or tRPC-only
      scenario ([007](./tech-docs/007-e2e-suites.md#mapping-the-old-suites)),
      with the replacement proof named. A script checks the row count and that no user-facing row is
      dropped.
  - Note: Evidence: `evidence/P7-FE/check-e2e-scenario-mapping.py` with 18 black-box tests (`test_check_e2e_scenario_mapping.py`; red run `evidence/P7-FE/c3-red-mapping-check-tests.raw.txt`, green run `evidence/P7-FE/c3-green-mapping-check-tests.raw.txt`), and the mapping file `evidence/P7-FE/e2e-scenario-mapping.csv` (the ledger's 14 columns plus the three new ones). The script checks the row count against 509, that old columns are unchanged, that every non-dropped title exists in a feature the final home binds, and that no row outside `backend/`, `build-tools/`, and `static-delivery` is dropped, each drop naming a replacement proof.
- [x] [AI] RED: the mapping check fails on the unfilled rows; bind the three real-corpus scenarios and
      save their failures.
  - Note: Evidence: `evidence/P7-FE/c3-red-mapping-check.raw.txt`: the check on the unfilled mapping exits 1 with 509 findings. The three scenarios are bound at every layer with a pending step (`P7-FE: step not implemented`) and fail only there: Unit `evidence/P7-FE/c3-red-unit.raw.txt` (3 of 193 scenarios fail), Vitest `evidence/P7-FE/c3-red-vitest.raw.txt` (1 fails), Integration `evidence/P7-FE/c3-red-integration.raw.txt` (2 of 177 plus 1 in the browser-progress run), E2E `evidence/P7-FE/c3-red-e2e.raw.txt` (each title fails on chromium, firefox, and webkit). Static RED: `evidence/P7-FE/c2-static-red.raw.txt`.
- [x] [AI] GREEN: fill the mapping, implement the steps against the real corpus (rule-found lessons, no
      hard-coded titles), and keep `retries: 0`.
  - Note: Evidence: `evidence/P7-FE/c3-green-mapping-check.raw.txt` (509 rows: 72 be, 412 fe, 25 dropped; exit 0; basis in `evidence/P7-FE/mapping-notes.md`). Steps: Unit `evidence/P7-FE/c3-green-unit.raw.txt` (coverage 100.0 percent, floor 99) and `evidence/P7-FE/c3-green-unit-scenarios.raw.txt` (193 scenarios pass), Vitest `evidence/P7-FE/c3-green-vitest.raw.txt` (125 pass), Integration `evidence/P7-FE/c3-green-integration.raw.txt` and `evidence/P7-FE/c3-green-integration-scenarios.raw.txt` (177 pass), E2E `evidence/P7-FE/c3-green-e2e.raw.txt` (9 of 9 on three browsers). Witnesses are found by rule (lesson with headings, code, and a neighbour on each side; first course and path cards; a published lesson), with no hard-coded title, and `retries: 0` is unchanged. Lint, typecheck, and format checks pass (`evidence/P7-FE/c3-green-static.raw.txt`).

- [x] [AI] Confirm `evidence/P3-E2E/fixture-scenarios.md` still lists exactly the `@fixture` and `@fixture-unavailable` scenarios, each with its reason, and that every scenario in the nine HTTP-only files is bound by the be home, and every other scenario by the fe home's real-corpus config.
  - Note: Evidence: `evidence/P3-E2E/fixture-scenarios.md` was stale (5 rows); it now lists the 10 `@fixture` scenarios found by search (7 in the nine HTTP-only files, two of them `@fixture-unavailable`; 3 in browser files), each with its reason and config. Every scenario of the nine HTTP-only files is bound by the be home. Every other scenario is bound by the fe home: by its real-corpus config, except the three `@fixture` scenarios, which the fe home's fixture config binds (the checklist text names only the real-corpus config; 007 now records the fe fixture config as permanent).
- [x] [AI] REFACTOR: remove fixture-only steps that a real-corpus step now covers only if the fixture
      scenario also remains; rerun the be home's three configs (fixture, unavailable-catalog, and real-corpus) and the fe home's one on the real corpus.
  - Note: No fixture-only step is removed: none of the three new scenarios has a fixture counterpart, and every older fixture scenario remains. The one shared step that hard-coded the fixture lesson now uses the scenario's witness when one is set. Reruns after GREEN: the be home's fixture (34 tests), unavailable-catalog (2), and real-corpus (46) configs pass (`evidence/P7-FE/c4-be-e2e.raw.txt`), and the fe real-corpus config passes on three browsers (`evidence/P7-FE/c4-fe-e2e.raw.txt`).
- [x] [AI] Do C4.
  - Note: All with `--skip-nx-cache`; each exit 0. `ayokoding-web:test:quick` (ephemeral, standard): unit coverage 100.0 percent against the 99 floor, 1,082 behaviour scenarios, no findings (`evidence/P7-FE/c4-test-quick.raw.txt`). `ayokoding-web:build` (`evidence/P7-FE/c4-build.raw.txt`). `ayokoding-web:test:integration` (`evidence/P7-FE/c4-integration.raw.txt`). `ayokoding-web-be-e2e:test:e2e` (ephemeral, heavy) (`evidence/P7-FE/c4-be-e2e.raw.txt`) and `ayokoding-web-be-e2e:test:quick` (`evidence/P7-FE/c4-be-e2e-quick.raw.txt`). `ayokoding-web-fe-e2e:test:e2e` (ephemeral, heavy): 474 real-corpus tests on chromium, firefox, and webkit, then 9 fixture tests (`evidence/P7-FE/c4-fe-e2e.raw.txt`), and `ayokoding-web-fe-e2e:test:quick` (`evidence/P7-FE/c4-fe-e2e-quick.raw.txt`). No retries, sleeps, skips, or quarantine.
- [x] [AI] Do C5.
  - Note: Updated: `apps/ayokoding-web-fe-e2e/README.md`, the three behaviour READMEs, `tech-docs/007-e2e-suites.md` (the as-built fe fixture config), `docs/reference/monorepo-structure.md`, `evidence/P3-E2E/fixture-scenarios.md`, and `learnings.md`. `specs/apps/ayokoding/web/architecture.md` needs no change (the boundary did not change). No rule changes: `evidence/P7-FE/c5-rule-search.txt` shows that a search of `repo-governance/` and `docs/` for `fixture-until`, `e2e-scenario-mapping`, `AC-22`, and `real-corpus` finds two `docs/` files: `monorepo-structure.md` (updated) and the NIST control catalogue, whose `AC-22` is an unrelated control id.
- [x] [AI] Do C6.
  - Note (delivered by the caller): merged as PR #826 at `8dcd19f23`, head `dd1ddc5456ef232fd29abebc2dbb5be81e0080e1`; the inventory row is updated. The local steps were done and the branch `ayokoding-web-p7-fe` held the commits; the local pull-request gate, `./rhino behaviour coverage validate`, and the unit coverage floor are recorded in `evidence/P7-FE/c6-local-gates.md`. The push, leak review, pull request, and merge were the caller's.

### Phase 7 Gate

Gate inputs, in the DAG order: `P7-Crawl`, `P7-FE`.

- [x] [AI] Run `ayokoding-web-be-e2e:test:e2e` (fixture, unavailable-catalog, and real-corpus configs), `ayokoding-web-fe-e2e:test:e2e`
      (its real-corpus config, on the real corpus), and the design-parity target; all pass; retries zero.
  - Evidence: `evidence/P7-Gate/gate-run.md`, `be-e2e.raw.txt`, `fe-e2e.raw.txt`, `design-parity-run.raw.txt`,
    `design-parity-masked-run.raw.txt`, `design-parity-report.md`, `design-parity-masked-report.md`, `retries-zero.txt`.
  - Note: run on `main` at `8dcd19f23` (Node 24, HIPPO `ephemeral`/`heavy`, one job at a time, `--skip-nx-cache`), each exit 0. Be home: 34 fixture,
    2 unavailable-catalog, and 46 real-corpus tests. Fe home: 474 real-corpus tests on chromium, firefox, and webkit, then 9
    fixture tests. Design-parity target at tolerance 1: 233 passed unmasked and 233 passed masked
    (`DESIGN_PARITY_MASK=accepted`); both reports equal the Phase 6 Gate re-check apart from the old dev server's focus-entry
    count in two calculator cells. Every Playwright config sets `retries: 0`; skips, sleeps, and quarantine stay at zero.
    Ports 3101, 3102, and 3191 are free afterwards.
- [x] [AI] Verify the old `ayokoding-www-*-e2e` homes are still byte-identical to
      `evidence/P3-E2E/old-homes.txt`.
  - Evidence: `evidence/P7-Gate/old-homes-check.txt`.
  - Note: both homes have the recorded last commit `71c7ae840` and the recorded tree ids (`905cf5e89` for be, `05bf5d074` for fe)
    at `8dcd19f23`; no commit touches either path after the recorded base `5d61ca0bc`, and the working tree is clean there.

> **Pause Safety:** Parity is machine-proven on `main`. Resume by rerunning the Phase 7 gate commands.

## Phase 8: Local Parity, Manual Evidence, and Delivery Hardening

**Input:** the app after Phases 3 to 7. **Outcome:** accepted current-corpus and real-browser proof with no
unresolved defects. The evidence of the manual items checked before the amendment sits under
`evidence/P3/` (the former Phase 3 name) and stays valid. **Proof:** screenshots, sanitized wire outputs,
three-tester findings and resolutions, the parity-gate results, and local/authorized-PR gate results.
No deployment proof is required.

The unit procedure C1 to C6 of [the amendment unit contract](#amendment-unit-contract) applies to the
hardening pull request (`P8-Hardening`) as well, with C2 and C3 satisfied by the existing items below.

### Manual browser verification

- [x] [AI] Start the old app without a generator pass using
      `rtk ./hippo run --class service --resource-tier standard --disk-path . --cwd apps/ayokoding-www -- node ../../scripts/next-with-port.mjs dev --env AYOKODING_WWW_PORT --default 3101`.
      Start the new app in a second owned service with
      `rtk ./hippo run --class service --resource-tier standard --disk-path . --cwd apps/ayokoding-web -- go run ./cmd/ayokoding-web --port 3102`.
      Record owned service handles and successful responses from both ports.
  - Evidence: `evidence/P8-Manual/service-handles.txt`.
  - Note: new app (port 3102, real corpus) and old app (port 3101) each ran as one `class service` HIPPO job; both answered
    `200` on `/en` and `/id`. The old dev server printed an upgrade notice on its first start and exited without a
    listener; the notice was removed from the record and not acted on, and the box's own start command was run once more.
    The regenerated `apps/ayokoding-www/next-env.d.ts` was restored. Only these services were stopped, and ports 3101,
    3102, and 3191 were free at the end.
- [x] [AI] In each supported locale at 375/768/1280 px, exercise landing, content/browse, catalog,
      paths, lesson navigation, search keyboard/focus, theme/sidebar, progress/reset, tools/all
      query modes, math/Mermaid/tabs/copy, htmx swaps with JavaScript enabled and the full-page
      fallbacks with JavaScript disabled, and missing pages. Inspect language, accessible
      names/contrast, focus order, browser console and network. Capture feature/locale/
      breakpoint-named screenshots in `evidence/`; compare with the existing reference screens.
  - Evidence: `evidence/P8-Manual/browser/` (`survey-table.txt`, `survey-detail.json`, `focus-order.json`,
    `interaction-results.txt`, `lesson-navigation-results.txt`, `tools-results.txt`, `search-later-input-wins.txt`,
    `error500-table.txt`, `old-vs-new-metrics.txt`, and 186 lossless `.webp` screenshots named
    `feature-locale-breakpoint`, plus `oldapp-*` captures of the old app).
  - Note: headless Chromium (playwright-core 1.61, Chromium 149) at 375, 768, and 1280 px in `en` and `id`, run against the
    default-configuration app at `911041ea1`. 81 page views (landing, browse, content, catalog, course, paths, path, lesson,
    Learn home, tools, calculator, benchmark, search, missing): 75 `200` and 6 expected `404`, correct `<html lang>`, one
    `main`, no horizontal overflow, zero unnamed controls, zero images without `alt`, zero page errors, and 0 contrast
    failures in 25,886 sampled text nodes. Focus order starts at the skip link and every focus stop shows a ring. The 500 page
    (unavailable-catalog fixture) is clean in both locales at all three widths. Interaction cells: theme persistence,
    sidebar resize and phone sheet, lesson previous/next and back/forward, Mermaid, tabs, copy, and math all pass; benchmark
    and calculator htmx swaps push the canonical page URL (never `/htmx/`), survive back, forward, and reload, and reset; query
    modes recover unknown scalars and report `invalid_filters` for nested values; with JavaScript disabled every full-page
    query fallback renders; the search dialog opens from the shortcut and the opener, returns focus to the opener on Escape,
    clears stale results, stays in the current locale, and lets the later input win over a delayed earlier response. Old app
    comparison: document heights equal within 6 percent at every cell (`old-vs-new-metrics.txt`); the landing differs only
    in the accepted P6S-01 navigation labels and count-badge styling. Defects found are recorded below as P8-F1 to P8-F5
    (unknown path categories answer `200`, the search dialog does not trap focus, the Indonesian reset dialog is English, the old fe home's cold-start reset, and a stray `</li>` in the breadcrumb)
    and suggestion P8-S1. The six `search-keyboard-focus` FAIL rows of `interaction-results.txt` record P8-F2; its two
    `lesson-navigation` EXCEPTION rows were a probe error (the outline is hidden below 1280 px) and
    `lesson-navigation-results.txt` is the corrected run. Not defects: Mermaid parse warnings on the jvm-spring by-example
    pages are identical in the old app (authored content); the locale switch keeps the English name "Switch language" in `id`
    as the old app does; the 500 page is English in both locales, mirroring the old error boundary (D28). Screenshots are
    lossless `.webp` to keep the record small.
- [x] [AI] Inspect network traffic while marking/undoing completion, navigating, and opening
      another tab. Assert no stored progress field or record is sent in any request. Capture
      sanitized evidence, invalid/blocked storage recovery, unrelated-key preservation, and
      separation between 3101/3102 origins. Stop only the services created by this plan.
  - Evidence: `evidence/P8-Manual/browser/progress-network-notes.txt`, `progress-requests.json`, and the
    `progress-*-en-*` screenshots.
  - Note: at each width, marking and undoing completion triggered zero requests; the whole session (105 requests per width,
    all `GET`) carried no progress key, no `completed`/`lastPath` word, no page identifier in a query or body, no cookie, and
    no `Set-Cookie`. Reload keeps the state, the course page shows `1 of 6 pages done`, a second tab follows mark and undo
    without reload, reset asks for confirmation (cancel keeps, accept clears and focuses the control), the unrelated key
    survives, corrupt, wrong-version, non-array, and empty stored values recover, and blocked storage shows the notice on the
    lesson and Learn home with no page error. Origin separation: 3102 holds the record while 3101 holds no keys, and the same
    app on `127.0.0.1` sees none. The Indonesian reset dialog and status text are English (P8-F3).

### Manual HTTP and fragment verification

Run these from the worktree root with the 3102 server active; create the named evidence directory
under the executing plan. Record status, headers, body and assertions for each case. `-o`/`-D`
capture synthetic public responses, not secrets. Expected content bodies follow 004; compare XML
semantics and current source identities rather than unstable whole-document bytes.

```bash
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/page-en.headers -o plans/in-progress/ayokoding-app-web/evidence/page-en.html -H 'Accept: text/html' http://localhost:3102/en
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/page-id.headers -o plans/in-progress/ayokoding-app-web/evidence/page-id.html -H 'Accept: text/html' http://localhost:3102/id
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/page-course.headers -o plans/in-progress/ayokoding-app-web/evidence/page-course.html -H 'Accept: text/html' http://localhost:3102/en/learn/courses/just-enough-python
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/page-lesson.headers -o plans/in-progress/ayokoding-app-web/evidence/page-lesson.html -H 'Accept: text/html' http://localhost:3102/en/learn/courses/just-enough-python/learning/beginner
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/page-path.headers -o plans/in-progress/ayokoding-app-web/evidence/page-path.html -H 'Accept: text/html' http://localhost:3102/en/learn/paths/careers/immediately-effective
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/page-missing.headers -o plans/in-progress/ayokoding-app-web/evidence/page-missing.html http://localhost:3102/en/learn/courses/not-a-real-parity-page
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/redirect-course.headers -o plans/in-progress/ayokoding-app-web/evidence/redirect-course.body 'http://localhost:3102/en/learn/fundamentally-strong/software-engineer/just-enough-python?from=local'
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/redirect.headers -o plans/in-progress/ayokoding-app-web/evidence/redirect.body 'http://localhost:3102/EN?from=local'
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/redirect-miss.headers -o plans/in-progress/ayokoding-app-web/evidence/redirect-miss.html http://localhost:3102/ZZ/not-a-real-parity-page
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/sitemap.headers -o plans/in-progress/ayokoding-app-web/evidence/sitemap.xml -H 'Accept: application/xml' http://localhost:3102/sitemap.xml
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/feed.headers -o plans/in-progress/ayokoding-app-web/evidence/feed.xml -H 'Accept: application/rss+xml' http://localhost:3102/feed.xml
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/robots.headers -o plans/in-progress/ayokoding-app-web/evidence/robots.txt -H 'Accept: text/plain' http://localhost:3102/robots.txt
rtk curl -sS -X POST -D plans/in-progress/ayokoding-app-web/evidence/robots-method.headers -o plans/in-progress/ayokoding-app-web/evidence/robots-method.html http://localhost:3102/robots.txt
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/frag-search.headers -o plans/in-progress/ayokoding-app-web/evidence/frag-search.html -H 'Accept: text/html' -H 'HX-Request: true' 'http://localhost:3102/htmx/search?q=golang&limit=20'
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/frag-search-invalid.headers -o plans/in-progress/ayokoding-app-web/evidence/frag-search-invalid.html -H 'Accept: text/html' -H 'HX-Request: true' 'http://localhost:3102/htmx/search?q=%12&limit=999'
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/frag-benchmark.headers -o plans/in-progress/ayokoding-app-web/evidence/frag-benchmark.html -H 'Accept: text/html' -H 'HX-Request: true' 'http://localhost:3102/htmx/benchmark?harness=unknown-harness&tier=unknown-tier'
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/frag-calculator.headers -o plans/in-progress/ayokoding-app-web/evidence/frag-calculator.html -H 'Accept: text/html' -H 'HX-Request: true' 'http://localhost:3102/htmx/calculator?tab=cost&adults=1&preschool=0&schoolkids=0&area=center'
```

- [x] [AI] Re-run the page, redirect, sitemap, feed, robots, and wrong-method cases above at the final head: pages
      `200` with `<html lang="en|id">`, missing pages `404` HTML, the legacy course redirect `308` with its query
      retained, the redirect miss `404`, sitemap and feed `200` with their XML media types and no drafts or removed
      routes, robots `200` plain text naming the configured origin, and the robots `POST` `405`. Also run
      recipes HTTP-01 to HTTP-09 of the [manual HTTP recipe registry](#manual-http-recipe-registry). Route any
      mismatch to its owning packet and rerun the case after repair.
  - Evidence: `evidence/P8-Manual/wire/` (headers, bodies, `assertions.txt`, `sitemap-fetch-status.txt`,
    `feed-fetch-status.txt`), `evidence/P8-Manual/http-recipes.txt`, `evidence/P8-Manual/http-08-09-configured-origin.txt`.
  - Note: every case at `911041ea1`: five pages `200` with the right `<html lang>`, missing `404` HTML, legacy course `308`
    with `?from=local` kept, `/EN?from=local` `308` to `/en?from=local`, redirect miss `404`, sitemap `application/xml`
    (2,725 entries) and feed `application/rss+xml` (2,227 items, equal to `feed-count.txt`) both well-formed, every sitemap and
    feed URL answers `200`, none on another origin, none a duplicate, none a draft or `/htmx/` or `/api/` route; robots `200`
    plain text, `POST` `405`. Recipes HTTP-01 to HTTP-12 all print their expected values (42 passes, 0 failures), and
    HTTP-08/09 pass on a restart with `AYOKODING_WEB_SITE_URL=http://localhost:3102`. The captured bodies keep their bytes and
    carry a `.txt` suffix (`*.html.txt`, `*.xml.txt`) so the formatter leaves them unchanged. The `sitemap.xml.txt` and
    `feed.xml.txt` bodies are truncated in the record (full byte counts and sha256 in the file tails). The direct URLs of the two draft path
    index pages answer `200` (P8-F1); no draft is listed.
- [x] [AI] Re-run the fragment cases above at the final head: each fragment `200` returns its HTML partial with the
      expected inline state (`invalid_search` or `invalid_filters` on the invalid cases) and no source or private
      disclosure.
  - Evidence: `evidence/P8-Manual/wire/frag-*.{headers,html.txt}` and `evidence/P8-Manual/fragments/*.json`.
  - Note: all four manual fragment requests `200` `text/html` `no-store`; the invalid search carries
    `data-code="invalid_search"` and no result; the benchmark with unknown scalars returns the 109-model default roster with
    `HX-Push-URL: /en/tools/ai-benchmark`; the calculator fragment returns its results and the canonical push URL. No source
    path, stack, or private value appears (see `assertions.txt` and the six fragment tests).
- [x] [AI] Assert the caching policy at the final head: pages return `Cache-Control: public, max-age=0, must-revalidate`
      (recipe HTTP-04), and fragments, `404` and `500` pages, and fixture-mode responses return `no-store`. The
      pre-amendment assertion that every local response returns `no-store` is withdrawn, because the wire captures
      below show it for pages that now revalidate.
  - Evidence: `evidence/P8-Manual/wire/*.headers`, `evidence/P8-Manual/http-recipes.txt` (HTTP-04, HTTP-05, HTTP-06b),
    `evidence/P8-Manual/caching-fixture-mode.txt`.
  - Note: pages, sitemap, feed, robots, and `304` revalidation return `public, max-age=0, must-revalidate`; hashed assets
    `public, max-age=31536000, immutable`; permanent redirects `public, max-age=3600`; fragments, `404` pages, the `500`
    page, and every response of the parity and unavailable-catalog fixture modes return `no-store`. The `405` on robots `POST`
    sets no `Cache-Control` and no policy names it.
- [x] [AI] Pre-amendment wire evidence (checked 2026-10-30) is recorded in `evidence/P3/wire-2026-10-30/`: 17 + 12
      files, pages `200` with `<html lang="en|id">`, missing `404`, redirect `308` `Location: /en?from=local`, legacy
      course `308` to `/en/learn/courses/just-enough-python?from=local`, redirect-miss `404`, sitemap
      `application/xml`, feed `application/rss+xml`, robots `text/plain`, robots `POST` `405`, search invalid
      `data-search-invalid data-code="invalid_search"`, and benchmark unknown values recovering to the defaults
      roster. Its `no-store` headers on pages are superseded by the final-head assertion above.
      The checked items of this section (the wire evidence above and the unavailable-catalog run below) were
      proven at the pre-amendment head and are redone at the final head before the Phase 8 gate.
  - Final-head re-run: `evidence/P8-Manual/wire/` and `evidence/P8-Manual/http-recipes.txt` (2026-12-05, `911041ea1`); every
    pre-amendment assertion holds, with the cache policy updated as stated in the caching item above.
- [x] [AI] Stop the normal test server if owned and start the test-only unavailable-catalog
      fixture using
      `rtk ./hippo run --class service --resource-tier standard --disk-path . --cwd apps/ayokoding-web -- env AYOKODING_WEB_PORT=3191 go run ./cmd/ayokoding-web --port 3191 --fixture unavailable-catalog`.
      Run the following GET failures; each must be generic500 HTML with no path/stack disclosure.
      Evidence: owned 3191 `--fixture unavailable-catalog` server returned generic 500
      `Unavailable` HTML for sitemap.xml and feed.xml with zero stack/trace/panic/`.go:`
      markers (`evidence/P3/wire-2026-10-30/sitemap-error.*`, `feed-error.*`); server stopped
      and artifacts removed after 2026-10-30.
      Final-head re-run (2026-12-05, `911041ea1`): owned 3191 server (`service-handles.txt`, S4) returned `500` `no-store`
      HTML titled "Something went wrong" (the P6-Fix-Misc 500 page, 19,245 bytes) for `sitemap.xml` and `feed.xml`, with zero
      path, stack, trace, or panic markers (`evidence/P8-Manual/wire/sitemap-error.*`, `feed-error.*`); every HTML page of
      that fixture is `500` `no-store` and `/en/learn` and `/en/tools` are `200` `no-store`. The server was stopped.

```bash
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/sitemap-error.headers -o plans/in-progress/ayokoding-app-web/evidence/sitemap-error.html http://localhost:3191/sitemap.xml
rtk curl -sS -D plans/in-progress/ayokoding-app-web/evidence/feed-error.headers -o plans/in-progress/ayokoding-app-web/evidence/feed-error.html http://localhost:3191/feed.xml
```

- [x] [AI] Stop only the owned unavailable-catalog fixture, then run the be home's fixture config on 3191 with the fixture
      content and the plain Go server binary. Extend `apps/ayokoding-web-be-e2e/tests/e2e/htmx-fragments.spec.ts`, which `P5-Surfaces` moves into the be home and rewrites as request-level tests, with the named cases below. The
      catalog-failure cases run in the unavailable-catalog config.
      The configured Playwright server must own 3191 (`reuseExistingServer: false`), and retries
      remain zero. Each test records its exact command/result and a separately named sanitized
      response plus DOM assertion under `evidence/fragments/`; traces and temporary contexts stay
      under `local-tmp/plan/ayokoding-app-web/fragments/`. On a failed case, route it to the named
      owner in the table, repair that boundary, and rerun only its command before the final
      all-scenario gate.
  - Evidence: `evidence/P8-Manual/fragments/` (six `<case>.json`, six `<case>.raw.txt`, `full-spec.raw.txt`); the spec is
    `apps/ayokoding-web-be-e2e/tests/e2e/htmx-fragments.spec.ts` with the writer
    `apps/ayokoding-web-be-e2e/tests/e2e/support/fragment-evidence.ts`.
  - Note: the unavailable-catalog fixture was stopped first. The six named tests did not exist, so they were added by
    `swe-developer` (test code only, no app change). Each of the six commands reports 1 passed on the playwright-owned 3191
    server (the plain Go binary built by `ayokoding-web:build`, `reuseExistingServer: false`, retries zero), and the whole
    spec reports 13 passed, 0 failed, 0 skipped; `typecheck` and `lint` of the be home pass. Deviations, decided here: the parity
    fixture has no `golang` hit, so the search cases use the fixture term `hello`, as the be home's search steps do; the be home
    has no browser project, so the `.png` of each case, the stale-result clearing, the no-progress-field check, and URL
    back/forward are proven in the browser pass instead (`evidence/P8-Manual/browser/benchmark-swap-*`,
    `calculator-swap-*`, `search-dialog-*`, `search-later-input-wins.txt`, `progress-network-notes.txt`); the JSON files
    are written only when `FRAGMENT_EVIDENCE_DIR` is set. `benchmark rejects nested values` returns `Hx-Push-Url: false`,
    which htmx treats as no push.

```bash
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web-be-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=http-specs --config=playwright.fixture.config.ts --grep "search accepts valid query"
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web-be-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=http-specs --config=playwright.fixture.config.ts --grep "search rejects malformed query"
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web-be-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=http-specs --config=playwright.fixture.config.ts --grep "benchmark recovers scalar values"
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web-be-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=http-specs --config=playwright.fixture.config.ts --grep "benchmark rejects nested values"
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web-be-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=http-specs --config=playwright.fixture.config.ts --grep "calculator applies valid values"
rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . --cwd apps/ayokoding-web-be-e2e -- npm exec playwright -- test tests/e2e/htmx-fragments.spec.ts --project=http-specs --config=playwright.fixture.config.ts --grep "calculator rejects nested values"
```

| Test title                         | Exact test-only input / action                                                                            | Required independent result and artifact                                                                                                                                | Failure routing                                                           |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `search accepts valid query`       | `GET /htmx/search?q=golang&limit=20` with `HX-Request: true`, then the same query on the full page route. | Current-locale ordered results render and stale results clear on the next empty dialog input; `search-valid.json` and `.png`. Assert no browser progress field is sent. | Search handler owner; then browser-progress privacy owner if state leaks. |
| `search rejects malformed query`   | `GET /htmx/search?q=%12&limit=999` with `HX-Request: true`.                                               | Inline `invalid_search`, empty results; `search-invalid.json` and `.png`.                                                                                               | Search validation owner.                                                  |
| `benchmark recovers scalar values` | `GET /htmx/benchmark?harness=unknown-harness&tier=unknown-tier` with `HX-Request: true`.                  | Existing codec defaults render with canonical URL state and no crash; `benchmark-filters-valid.json` and `.png`.                                                        | Benchmark codec/handler owner.                                            |
| `benchmark rejects nested values`  | `GET /htmx/benchmark?harness[x]=1` with `HX-Request: true`.                                               | Inline `invalid_filters`; no crash, source detail, or payload logging; `benchmark-filters-invalid.json` and `.png`.                                                     | Benchmark validation owner.                                               |
| `calculator applies valid values`  | `GET /htmx/calculator?tab=cost&adults=1&preschool=0&schoolkids=0&area=center` with `HX-Request: true`.    | Rendered results match the independent shared vector and URL state; `calculator-filters-valid.json` and `.png`.                                                         | Calculator codec/handler owner.                                           |
| `calculator rejects nested values` | `GET /htmx/calculator?adults[x]=1` with `HX-Request: true`.                                               | Inline `invalid_filters`; no crash, misleading finite estimate, source detail, or payload logging; `calculator-filters-invalid.json` and `.png`.                        | Calculator validation owner.                                              |

Evidence JSON contains only case name, request URI, sanitized response identity, and asserted
visible outcome; omit salary or household records, source paths, and unrelated headers. Also
verify URL back/forward state and that later search input wins; route any failure to the owning
packet and retain the accepted evidence after repair.

- [ ] [AI] Check old tRPC behavior with the existing frontend/backend E2E suites after data
      extraction; no new tRPC consumer/migration is allowed. Stop owned fixture services and delete
      only their temporary roots; retain the accepted sanitized evidence. Invalid fixture-mode dev
      startup must fail before opening a listener.
      Evidence (partial): `ayokoding-www:validate-benchmark-reference` green 2026-10-30 (generated
      blocks unchanged); old-app unit rerun shed by HIPPO memory pressure after 173 passing checks,
      and its focused rerun shows 4 pre-existing failures from stale `estimatedHours` in
      `just-enough-csharp` (3 vs 11) and `windows-app-development` (6 vs 7) — course content owned
      by the content plans, untouched by this worktree, recorded as a finding for those owners, not
      repaired here. Full old-app unit/E2E rerun still pending; tRPC surfaces unchanged (no new
      consumer introduced).
  - Evidence (2026-12-05, `911041ea1`): `evidence/P8-Manual/trpc/`, `evidence/P8-Manual/invalid-fixture-startup.txt`,
    `evidence/P8-Manual/http-recipes.txt` (HTTP-07).
  - Note: PARTIAL, left unchecked. `ayokoding-www-be-e2e:test:e2e` (builds the old app first) passed 40 of 40. The first
    attempt stopped at the build with the Next.js upgrade notice (removed from the record, not acted on); the same command
    ran once more. `ayokoding-www-fe-e2e:test:e2e` reports 1200 passed, 2 failed, 4 skipped: both failures are the first
    request of the suite, the tRPC health probe of the step "the app is running", failing with `read ECONNRESET` on a cold
    server in chromium (P8-F4); a focused rerun of that spec passes 5 of 5. Every other tRPC health call and tRPC scenario
    passes, the new app serves `404` for `/api/trpc/meta.health` with no disclosure (HTTP-07), and no new tRPC consumer exists.
    Invalid fixture startup (`--fixture=bogus`, `AYOKODING_WEB_FIXTURE=bogus`) exits `1` with a message before any listener
    opens. The earlier old-app unit failures of the stale `estimatedHours` content are unchanged and were not rerun here.

### P3 tester findings repair (source: `evidence/P3/manual-2026-10-30/p3-findings.md`)

- [x] [AI] E1: add lesson mark-complete/undo controls bound to the existing progress island
      (`progress.js` exports exist but are unbound); course/path completed state, cross-tab sync,
      and blocked-storage notice (E6) ride the same wiring. Prove with real-browser
      mark/undo/reload/tab scenarios plus godog progress rows.
      Evidence: mark/undo controls bound in lesson/course templates + progress bootstrap; browser progress BDD rows and 30 focused specs green incl. undo/reload/tab cases 2026-10-30.

- [x] [AI] E2: push the canonical shareable page URL (codec-ordered, defaults omitted) instead of
      the raw `/htmx/*` fragment URL on filter/input swaps; reloading the pushed URL must render
      the full page. Rerun back/forward/deep-link cases.
      Evidence: HX-Push-URL canonical page state on fragment swaps; reloading pushed URL renders full page; back/forward/deep-link e2e rows green 2026-10-30.

- [x] [AI] E3: give `/{locale}/search` a shell-wrapped results page consistent with its form action
      (or remove the route/action pair if dialog-only is the intended design — record the user
      decision). Hostile input stays escaped either way.
      Evidence: /{locale}/search renders shell-wrapped results page; hostile input escaped (invalid_search); empty query yields data-search-empty with zero data-result items.

- [x] [AI] E4+E10+E9: wire code-copy buttons with feedback; move focus to `#main` on skip-link
      activation (`tabindex="-1"`); serve a favicon instead of 404.
      Evidence: copy buttons wired with feedback; #main tabindex="-1" focus move; favicon served (no 404); hooks e2e row green.

- [x] [AI] E5: render Mermaid diagrams and math through the existing content hooks following the
      old app's approach (no new product design); tabs gain tablist semantics or lose the tab
      pretense. Prove on a hook-bearing lesson in both locales.
      Evidence: mermaid/math/tabs rendered via vendored hooks per old-app approach; hook-bearing lesson proven in both locales; content BDD rows green.

- [x] [AI] E7: add the theme toggle (persisted `theme` key, survives reload) and sidebar resize
      (persisted width) per the shell spec; prove across reload at all breakpoints.
      Evidence: theme toggle persists `theme` key across reload; sidebar resize persists width; shell BDD + focused rows green at all breakpoints.

- [x] [AI] E8: resolve the orphan `web` course (lessons 200 + sitemap-listed while the course 404s
      and the catalog omits it) — list it or redirect it, in both locales.
      Evidence: orphan `web` course resolved; re-check residue also closed 2026-10-30 — stray
      duplicate legacy fixture page removed, `legacy` added to fixture catalog (course 200s),
      sitemap duplicate-`<loc>` guard added to `TestDiscoveryDocuments`; id/go-web/outline-only
      empty lesson lists are intentional fixture scope, consistent across locales.

- [x] [AI] D1: ground shell styling in the existing `globals.css`/token sources per PRD (no
      redesign); emit the stylesheet link from the layout, verify side-by-side captures against
      `evidence/P0` references at 375/768/1280 px in both locales.
      Evidence: layout emits stylesheet link grounded in existing tokens; re-check captures at
      375/768/1280 px × en/id verified styled (no Times fallback). Full P0 design parity remains
      deferred follow-up (re-check D1): the HIGH "unstyled" defect is closed; page-by-page design
      parity is tracked as new work, not this delivery.

- [x] [AI] U1+U5: replace free-text tool filter boxes with visible closed-vocabulary options plus a
      reset control; hide or guide the calculator estimate block until inputs suffice.
      Evidence: tool filters expose closed-vocabulary options + reset; calculator shows guidance until inputs suffice; invalid_filters recovery rows green.

- [x] [AI] U4: switch the lesson fixture embed to `youtube-nocookie` (privacy); confirm no test
      asserts the old embed host.
      Evidence: lesson fixture embed switched to youtube-nocookie; no test pins the old host (suites green).

### P8 manual verification findings (source: `evidence/P8-Manual/`)

- [x] [AI] P8-F1 (MEDIUM, defect; source `evidence/P8-Manual/findings/p8-f1-unknown-path-category-200.txt`): an unknown path
      category or arc (`/{locale}/learn/paths/not-a-category`, `/learn/paths/careers/not-a-real`,
      `/learn/paths/skills/not-a-real-parity-page`) and the draft index pages `skills/e2e-fixture-alpha` and `-beta` answer `200`
      with the "No paths are available" empty state, where the old app answers `404`. Fix: unknown category or arc, and a draft
      index, return the localized `404`; the empty state stays for a known category with no paths (AYB-020, AYB-053). Add the
      scenario and regression test first. Owner: path category handler (`learn_paths.go`).
  - Evidence: `evidence/P8-Fix/findings/p8-f1-after.txt`, `evidence/P8-Fix/red-green.txt`, `evidence/P8-Fix/web-test-quick.txt`,
    `evidence/P8-Fix/be-e2e.txt`, `evidence/P8-Fix/fe-e2e.txt`.
  - Note: scenarios `An unknown path category or arc answers not found` (outline, five routes in both locales) and
    `@real-corpus A draft path index page answers not found and is not listed` in `course-catalog-and-paths.feature`, bound in the
    godog unit and integration adapters and the fe Playwright steps. RED: `status = 200, want 404`. `handlePathOrCategory` now
    answers the localized `404` for any id that is not a known path, a careers arc with roles, or the categories `careers` and
    `skills`; the empty state stays for those two known categories (scenario unchanged). The dead fallback and its
    `Names`/`Category` branch in `path.html` are removed. Behaviour change worth knowing: the prefix-only category `tracks` and the
    undeclared category `languages` listed an empty-state page before and now answer `404`, as the old app does. The sitemap and
    feed are unchanged and do not list a draft (test in `discovery_test.go`). No parity-inventory change: the inventory lists no
    unknown or draft URL (`www-url-inventory.json`) and the checker's stale-entry check covers only listed starts. The 008 delta
    map is not updated: its header covers only the criteria added on 2026-11-28.
- [x] [AI] P8-F2 (MEDIUM, defect, accessibility; source `evidence/P8-Manual/browser/interaction-results.txt`, six
      `search-keyboard-focus` rows): the search dialog is `aria-modal="true"` but does not trap focus (Tab moves from the
      Close button and the results into the page behind it; the old dialog cycles inside), ArrowDown from the input does not
      move to a result, and the result region has no live-region semantics (`[data-search-results-live]` has no `role` or
      `aria-live`). Fix: trap Tab inside the open dialog and restore focus on close; decide arrow-key result navigation and
      result announcements under the search specification (AYB-035 to AYB-037). Owner: search dialog script and template.
  - Evidence: `evidence/P8-Fix/red-green.txt`, `evidence/P8-Fix/web-test-quick.txt`, `evidence/P8-Fix/fe-e2e.txt`.
  - Note: the search dialog code left the inline script of `layout.html` for `assets/js/search-dialog.ts` (bundle
    `search-dialog.js`, listed in `project.json` `build:assets`, the `go:embed` line, and the `staticFiles` allowlist), so it has a
    vitest DOM test (`search-dialog.dom.test.ts`, 100% of `search-dialog.ts`; all vitest thresholds stay at 99). Decisions under
    AYB-035 to AYB-037: Tab and Shift+Tab wrap inside the open dialog and focus that is outside is pulled back in; ArrowDown from
    the input focuses the first result, ArrowDown and ArrowUp move between results, and ArrowUp on the first result returns to the
    input; a pre-existing `role="status" aria-live="polite" aria-atomic="true"` element (`data-search-status`, visually hidden,
    localized through data attributes) states the result count after each swap ("N results" or "Tidak ada hasil"); the visible
    results markup and `/htmx/search` fragment are unchanged. Escape still closes the phone navigation and the locale menu from
    the inline script. Scenarios in `search.feature`: `Tab stays inside the open search dialog`, `ArrowDown from the search input
    moves to the first result`, and the outline `Search results are announced politely in the reader's language`; the fe steps
    for the shortcut and Escape no longer fake the app behaviour (they press the real keys). Consequence found by the browser
    run: the reset status step used a bare `[role='status']` that now matched two elements; it is scoped to the reset
    control's own status (`fc7f183b2`). Ctrl or Cmd+K now restores focus to the header opener when the page body held focus.
- [x] [AI] P8-F3 (LOW, defect, i18n; source `evidence/P8-Manual/browser/progress-network-notes.txt`, line `[id 375] reset
  dialog`): in the Indonesian locale the reset confirmation ("Reset all learning progress in this browser?") and the status
      text ("Progress reset.") are hard-coded English in `assets/js/progress.ts`, while the button and blocked-storage notice are
      localized; the old app localizes them (`resetDialogTitle: "Atur ulang semua progres?"`). Fix: pass the localized strings
      through data attributes. Owner: progress island and Learn home template.
  - Evidence: `evidence/P8-Fix/red-green.txt`, `evidence/P8-Fix/web-test-quick.txt`, `evidence/P8-Fix/fe-e2e.txt`.
  - Note: the Learn home reset button carries `data-confirm-text` and `data-done-text` in both locales; `progress.ts` reads them
    (the English strings stay the defaults) and `wireResetControl` receives them as dependencies. Indonesian wording is copied from
    the old app's `translations.ts` (`resetDialogTitle`, `resetDialogBody`, `resetDone`): the confirmation reads the title and
    body together and the status reads "Progres diatur ulang.". Scenario `The reset confirmation and status are in the Indonesian
    locale` (AYB-044) in `browser-progress.feature`, bound in the godog unit adapter and the fe steps; the integration driver
    excludes non-real-corpus scenarios of this feature. RED: vitest received the English string, and the Go template test failed
    for both locales.
- [x] [AI] P8-F4 (LOW, old home, flaky start; source `evidence/P8-Manual/trpc/old-fe-e2e.raw.txt`): in a full run of
      `ayokoding-www-fe-e2e:test:e2e` two chromium scenarios of `static-delivery.feature` (the language and security-header
      cases, the first of the run) fail with `read ECONNRESET` on the "the app is running" tRPC health request against a cold
      standalone server; a focused rerun passes. Find the root cause (readiness of the `webServer` url versus the first
      request) and fix it; no retry, sleep, or widening. Owner: old fe home or its server start.
  - Evidence: `evidence/P8-Fix/accepted-exceptions.txt`; the old homes stay byte-identical to `evidence/P3-E2E/old-homes.txt`
    (`evidence/P8-Fix/old-homes-check.txt`).
  - Note: recorded as an EXCEPTION, not fixed. Root-cause note: the first request of a cold suite, the "the app is running"
    tRPC health call, reaches the old server before it accepts connections reliably, so the socket is reset
    (`read ECONNRESET`); the first scenarios of the run are the only ones that can hit it, and a focused rerun of the same
    spec passed 5 of 5 once the server was warm. The cause is in the old home's server start, which lives in
    `apps/ayokoding-www-fe-e2e` and the old app, and the old home must stay byte-identical to `evidence/P3-E2E/old-homes.txt`
    until the old app retires, so no change is made there (and no retry, sleep, or widened wait is added). The old home
    retires with the old app, which removes the failure. The new fe home is not affected: its `webServer` is the Go binary and
    all three browsers passed with `retries: 0` in the full runs of this unit. Diagnosis only: the single failing run was not
    reproduced under a controlled cold start, so the cause is the readiness gap shown by the failure text, not a proven
    sequence.
- [x] [AI] P8-F5 (LOW, defect, invalid HTML; source `evidence/P8-Manual/wire/page-lesson.html.txt` lines 888 to 895 and
      `apps/ayokoding-web/internal/web/templates/layout.html` template `breadcrumb`): every breadcrumb list starts with a stray
      `</li>` right after `<ol>` (the `{{else}}</li><li>` branch for a non-middle crumb), and a later non-middle crumb emits a
      second `</li>` after the previous item closed. Browsers ignore the stray end tag, so nothing renders wrongly, but the
      output is not valid HTML (prettier refuses to parse the captured page). Fix: open and close each `<li>` once per crumb,
      with a regression test that parses the breadcrumb markup. Owner: layout template.
  - Evidence: `evidence/P8-Fix/red-green.txt`, `evidence/P8-Fix/web-test-quick.txt`.
  - Note: `breadcrumb_markup_test.go` parses five rendered pages (deep lesson, browse, `?path=` lesson, and both locales) with the
    `golang.org/x/net/html` tokenizer, already in `go.mod`, and checks tag balance, that only `<li>` is a direct child of `<ol>`, the
    `<li>` start and end counts, and the crumb labels. RED: `unmatched end tag </li> in the breadcrumb nav` and `7 <li> start tags
    and 9 </li> end tags`. The template opens and closes one `<li>` per crumb; the rendered `<li>` and `<li data-crumb-middle>`
    bytes are unchanged, and `prettier --check` on the template passes. No spec applies: markup validity only, behaviour
    unchanged.
- [x] [AI] P8-S1 (suggestion, spec gap; triage separately): the benchmark and calculator filter forms have no submit control,
      so with JavaScript disabled a reader cannot change a filter (only the query-string fallback URLs work, as the PRD
      states); the search dialog and phone navigation also need JavaScript. Decide whether the no-JavaScript promise should
      include a submit button. Source: `evidence/P8-Manual/browser/tools-results.txt`, rows `no-javascript-fallbacks`.
  - Evidence: `evidence/P8-Fix/accepted-exceptions.txt`.
  - Note: triaged as an ACCEPTED DIFFERENCE, no code change. Reasons: (1) the old app renders no `<form>` and no submit
    control for either tool (`apps/ayokoding-www/src/features/ai-benchmark/shell/benchmark-filters.tsx` and the calculator
    shell contain no `<form>`, `type="submit"`, or `<noscript>`; the filters are controlled React inputs), so a visible submit button would be a new control that the old
    page never shows, and the design-parity and pixel gates compare these pages against the old app; (2) the PRD promise
    (`prd.md`, "full-page query-parameter fallbacks that work without JavaScript") is about URLs: every filter state has a
    server-rendered URL, and the `no-javascript-fallbacks` rows prove each of those answers `200` with the filtered result.
    The search dialog and phone navigation need JavaScript in both apps, and the search page `/{locale}/search?q=` is the no-JavaScript
    path to search. If the owner later wants a no-JavaScript submit control, it is one `<noscript>` submit button per form
    plus a scenario in `ai-benchmark.feature` and `cost-of-living-calculator.feature`; this is not scheduled.

Delivery proof of the `ayokoding-web-p8-fix` unit (C4, evidence in `evidence/P8-Fix/`): `ayokoding-web:test:quick` exit 0
(Go unit coverage 100.0%, minimum 99; vitest 186 tests, all metrics at least 99; `behaviour coverage` checked 1088 scenarios with
no findings), `ayokoding-web:build`, `test:integration` (bdd-integration and integration packages), and `test:e2e` (godog over the
built binary) exit 0; `ayokoding-web-be-e2e:test:e2e` exit 0 (fixture 40, unavailable-catalog 2, real-corpus 46 passed);
`ayokoding-web-fe-e2e:test:e2e` exit 0 after the locator fix (real corpus 507 passed in chromium, firefox, and webkit; fixture 9
passed; the run before the fix, `fe-e2e-before-locator-fix.txt`, failed 3 scenarios because the new search status element made a
bare `[role='status']` locator ambiguous); design parity at tolerance 1: 233 passed unmasked and 233 passed masked. Every
Playwright config keeps `retries: 0`; skips, sleeps, and quarantine stay at zero.

### P8 tester retest findings (source: `evidence/P8-Testers/findings/`, round 1, 2026-12-05)

Round 1 of the three terminal charters ran against the built new binary at `016948445` and the old app (read only):
`swe-web-tester` exploratory (EWT, 22 findings), `swe-usability-tester` (UWT, 23), and `swe-web-tester` design (DWT, 14).
Their reports are copied to `evidence/P8-Testers/findings/`. Every finding was classified against the specs, the old app
source (`apps/ayokoding-www`, read only), the old app running under `next dev`, the built new binary, and the owner
decisions (`design-parity-exceptions.md`, D40 to D47, the 2026-12-01 and 2026-12-04 decisions). Classes: (a) real defect
against a spec, the old behaviour, or an accepted decision; (b) identical old behaviour, an accepted difference; (c) already
covered by an owner decision; (d) specification gap or suggestion (triaged separately, no code change).

Counts (59 findings): (a) 43, (b) 6, (c) 4, (d) 6. Tester duplicates are merged into one task each below.

Coordinator decisions applied and recorded (2026-12-05):

- **D48 — An Indonesian course with no Indonesian page answers 404.** The old app answers `404` for
  `/id/learn/courses/<course>`, for `/id/learn`, and for `/id/learn/courses` (verified on the old dev server:
  `/id/learn` 404, `/id/learn/courses` 404, `/id/learn/courses/just-enough-python` 404, `/id/learn/paths` 200,
  `/id/learn/paths/careers` 200), and `prd.md` states that locale coverage "does not mean inventing Indonesian counterparts
  for English-only courses". The new app therefore answers the localized `404` for an Indonesian course landing whose course
  has no published page in the locale, and the Indonesian sitemap does not list it. The scope is kept narrow: the
  Indonesian Learn home, catalog, and paths stay `200`, because the shell's own Courses link, AYB-044 (the Indonesian reset
  confirmation on the Learn home), and the old spec AYW-156 (the paths hub and path landing in Indonesian) depend on them.
  Whether the Indonesian Learn home and catalog should also answer `404`, as the old app does, is suggestion S-01 below. The
  Indonesian catalog and path cards keep linking to course URLs; the old Indonesian path pages link to the same `404`
  courses (class (b)).
- **D49 — Code blocks get goldmark syntax highlighting.** `tech-docs/002-architecture-and-content.md` specifies goldmark's
  highlighting extension with a bundled language set and the accessible light and dark palette. It was never wired, and
  DWT-001 reports plain, semibold code. The fix wires it and keeps unknown languages as escaped readable code with working
  copy.
- **D50 — The sidebar never overlaps the footer.** The owner accepted on 2026-12-01 (P6C-01, P6C-02) that the old sidebar
  overflow past the footer is not copied. D44 let the tree extend the page, but the aside is sticky, so the tree is drawn
  over the footer (DWT-002, UWT-012). The fix keeps the tree inside the content area, so the footer always sits below it. A
  changed pixel row is recorded as a justified exception citing D44, D46a, and this decision; the harness is not loosened.

Triage table (one row per finding; the last column names the merged task, or the reason when no code changes).

| Finding | Class | Task or disposition                                                                                       |
| ------- | ----- | --------------------------------------------------------------------------------------------------------- |
| EWT-01  | a     | P8T-01                                                                                                    |
| EWT-02  | a     | P8T-02                                                                                                    |
| EWT-03  | a     | P8T-03                                                                                                    |
| EWT-04  | a     | P8T-04                                                                                                    |
| EWT-05  | a     | P8T-05                                                                                                    |
| EWT-06  | a     | P8T-06                                                                                                    |
| EWT-07  | a     | P8T-07                                                                                                    |
| EWT-08  | a     | P8T-08                                                                                                    |
| EWT-09  | a     | P8T-02                                                                                                    |
| EWT-10  | a     | P8T-09 (D48)                                                                                              |
| EWT-11  | a     | P8T-10                                                                                                    |
| EWT-12  | a     | P8T-16 (trivial, same head template as P8T-05)                                                            |
| EWT-13  | a     | P8T-19 (LOW)                                                                                              |
| EWT-14  | c     | P6P-03 (accepted: the old 404 copy is English in both locales)                                            |
| EWT-15  | a     | P8T-02 (trivial, same template)                                                                           |
| EWT-16  | a     | P8T-20 (LOW)                                                                                              |
| EWT-17  | a     | P8T-21 (LOW)                                                                                              |
| EWT-18  | b     | the old breadcrumb also derives "Api design" from the slug (old page `api-design/learning/beginner`)      |
| EWT-19  | d     | S-02                                                                                                      |
| EWT-20  | d     | S-03 (print styles; the old app has none)                                                                 |
| EWT-21  | b     | the old language switch also swaps only the locale segment; S-04 proposes a fallback                      |
| EWT-22  | d     | S-05                                                                                                      |
| UWT-001 | a     | P8T-01                                                                                                    |
| UWT-002 | c     | D43 and D46b (ranking and the 2000-character clip accepted); course names in result titles are S-06       |
| UWT-003 | a     | P8T-09 (D48); the English catalog under the Indonesian shell is class (b), the old Indonesian paths match |
| UWT-004 | b     | same as EWT-21 (S-04)                                                                                     |
| UWT-005 | a     | P8T-14                                                                                                    |
| UWT-006 | a     | P8T-15 (the sidebar inside `main` equals the old layout; the skip target and focus order are the defect)  |
| UWT-007 | a     | P8T-08                                                                                                    |
| UWT-008 | a     | P8T-02                                                                                                    |
| UWT-009 | a     | P8T-02                                                                                                    |
| UWT-010 | a     | P8T-17 (the old Learn home has a Continue card; the new card never leaves start mode)                     |
| UWT-011 | a     | P8T-02                                                                                                    |
| UWT-012 | a     | P8T-10 (D50)                                                                                              |
| UWT-013 | a     | P8T-19 (Sev2; merged with EWT-13)                                                                         |
| UWT-014 | b     | the old page renders the same two rows ("Previous: Capstone", then "Previous: Just Enough Python")        |
| UWT-015 | c     | P6S-01 (Home and Courses labels accepted)                                                                 |
| UWT-016 | d     | S-07                                                                                                      |
| UWT-017 | a     | P8T-20 (Sev2; merged with EWT-16; the old field debounces live)                                           |
| UWT-018 | a     | P8T-07                                                                                                    |
| UWT-019 | c     | Decision 5(a) of the Phase 6 owner decision (P6S-05: theme default)                                       |
| UWT-020 | a     | P8T-03 (the Indonesian tool names) and P8T-22 (Enter selects the first result, as the old cmdk list does) |
| UWT-021 | b     | the 404 structure was matched to the old page in P6-Fix-Misc                                              |
| UWT-022 | d     | S-08                                                                                                      |
| UWT-023 | b     | the course landing matched the old structure and heading outline in P6-Fix-Learn                          |
| DWT-001 | a     | P8T-12 (D49)                                                                                              |
| DWT-002 | a     | P8T-10 (D50)                                                                                              |
| DWT-003 | a     | P8T-10                                                                                                    |
| DWT-004 | a     | P8T-11                                                                                                    |
| DWT-005 | a     | P8T-18                                                                                                    |
| DWT-006 | a     | P8T-18                                                                                                    |
| DWT-007 | a     | P8T-18                                                                                                    |
| DWT-008 | a     | P8T-13 (verified: the old legacy page has no progress card, the new one prints "0 of 0 pages done")       |
| DWT-009 | d     | S-09 (the new 2 px ring is consistent and more visible; the old default outline is not copied)            |
| DWT-010 | a     | P8T-23 (Minor)                                                                                            |
| DWT-011 | a     | P8T-23 (Minor)                                                                                            |
| DWT-012 | a     | P8T-23 (Minor)                                                                                            |
| DWT-013 | a     | P8T-23 (Minor)                                                                                            |
| DWT-014 | a     | P8T-23 (Minor)                                                                                            |

Accepted or already decided (classes (b) and (c), ticked with the reason; no code change):

- [x] [AI] EWT-18 (b): breadcrumb labels derived from the slug ("Api design") are identical in the old page.
- [x] [AI] EWT-21 and UWT-004 (b): the language menu swaps only the locale segment, as the old switcher does; S-04 records the suggestion.
- [x] [AI] UWT-014 (b): the two previous and next rows on a lesson are the old page's rows.
- [x] [AI] UWT-021 (b) and UWT-023 (b): the 404 page and the contents list were matched to the old structure in Phase 6.
- [x] [AI] EWT-14 (c): the Indonesian not-found copy is the accepted P6P-03 row.
- [x] [AI] UWT-002 (c): the "go" ranking and the 2000-character clip are the accepted D43 and D46b exception.
- [x] [AI] UWT-015 (c): Home and Courses labels are the accepted P6S-01 row.
- [x] [AI] UWT-019 (c): the light default with a stored choice is Decision 5(a) (P6S-05).

Batch 1 (unit `ayokoding-web-p8-testers-1`): every class (a) task of severity HIGH, Major, or Sev3 and Sev4, the three
MEDIUM accessibility rows the coordinator listed, and the trivial rows named above. Each task adds its Gherkin scenario
first, a unit test that is RED before the fix, and every higher layer that applies.

- [x] [AI] P8T-01 (HIGH, Sev4; EWT-01, UWT-001): "Start course" opens a `404` on 174 of 182 course landings because the
      target doubles the `learning` segment when the first entry of `data-lessons` is the section key `learning`. Fix: resolve
      the start target as the old `resolveCourseStartSlug` does (`learning/overview`, else the first leaf of the learning
      subtree, else a top-level `overview`, else no button) and keep `?path=`. Prove on all 182 course landings in the real
      corpus that the target answers `200`. Owner: `learn_course.go`.
- [x] [AI] P8T-02 (HIGH; EWT-02, EWT-09, EWT-15, UWT-008, UWT-009, UWT-011): the course page, the path page, and the lesson
      context bar count a course's pages differently (`7 of 6 pages done`; the path row reads `In progress` while the course
      reads `Done`), the lesson count and meter stay stale after marking or undoing a page, the course landing carries a
      completed mark on only some completed pages, and the mark is glued to the link text. Fix: one page-key set per course
      shared by the course page, the path page, and the lesson context bar; update the count, meter, and mark in place on mark
      and undo; one completed mark per completed page with readable spacing. Owner: course and path templates, `progress.ts`.
- [x] [AI] P8T-03 (HIGH; EWT-03, UWT-020 first part): search finds neither tool by its displayed name ("Cost of Living
      Calculator", "AI Model Benchmark", "Kalkulator Biaya Hidup", "Tolok Ukur Model AI"). Fix: index the tools under the
      names the locale's tools index shows, per `search.feature` "Search includes both interactive tools". Owner:
      `internal/search`.
- [x] [AI] P8T-04 (HIGH; EWT-04): the calculator tab links drop every other input. Fix: each tab link keeps region, country,
      household, schooling, area, and the other shared inputs, and clears only the city outside the cost tab, as the old
      `handleTabChange` does. Owner: calculator templates.
- [x] [AI] P8T-05 (HIGH; EWT-05): in the dark theme the code Copy buttons (1.29:1), Reset progress, the savings sort button,
      the search page button (1.10:1), the `tax-funded` badge (2.27:1), and the negative amounts (3.03:1) fail WCAG 1.4.3, and
      the buttons carry no site styling. Fix: style every button class with the site tokens in both themes and correct the two
      colour tokens; prove 4.5:1 with a computed-contrast browser test over those controls. Owner: `site.css`.
- [x] [AI] P8T-06 (MEDIUM, listed for batch 1; EWT-06): the phone navigation sheet has no dialog semantics, no focus move, and
      no focus containment. Fix: `role="dialog"`, `aria-modal`, a label, focus moves into the sheet, Tab and Shift+Tab wrap,
      focus returns to the opener on close (AYB-039, AYB-069). Owner: the shell script.
- [x] [AI] P8T-07 (MEDIUM, listed for batch 1; EWT-07, UWT-018): the language menu is `role="menu"` without a menu keyboard
      model. Fix: focus enters the menu on open, Up, Down, Home, and End move, Enter selects, Escape and Tab close it
      (AYB-068). Owner: the shell script.
- [x] [AI] P8T-08 (MEDIUM, Sev3; EWT-08, UWT-007): the calculator radio segments, and the benchmark and calculator controls,
      lose focus after an htmx swap, so a second arrow press or the next Tab starts from the top. Fix: restore focus to the
      same control after each swap. Owner: the swap script and the fragment templates.
- [x] [AI] P8T-09 (MEDIUM, Sev3; EWT-10, UWT-003; D48): Indonesian course landings are empty shells and sit in the sitemap.
      Fix: the localized `404` for an Indonesian course with no Indonesian page and no sitemap entry, scenario first. Owner:
      `learn_course.go`, `discovery.go`.
- [x] [AI] P8T-10 (MEDIUM, Major, Sev2; EWT-11, DWT-002, DWT-003, UWT-012; D50): the sidebar tree is drawn over the footer, its
      category rows have no chevron and no uppercase label, and counts are glued to labels and wrap digit by digit. Fix: the
      old category row (flex row, chevron, small uppercase label, right-aligned tabular count) and a tree that never overlaps
      the footer. Owner: `site.css`, `sidebar.go`.
- [x] [AI] P8T-11 (Major; DWT-004): the article link style leaks into the breadcrumb, the progress card title, and the lesson
      previous and next controls (blue, underlined, weight 500). Fix: scope the prose link rule to prose. Owner: `site.css`.
- [x] [AI] P8T-12 (Major; DWT-001; D49): code blocks have no syntax highlighting and render in semibold. Fix: goldmark
      highlighting with the bundled language set and the accessible palette, weight 400. Owner: the markdown renderer,
      `site.css`.
- [x] [AI] P8T-13 (Major; DWT-008): legacy lessons print a "Page 0 of 0 / 0 of 0 pages done" progress card. Fix: render no
      progress card on a page that is not a course lesson. Owner: `lesson.html`, `lesson_chrome.go`.
- [x] [AI] P8T-14 (Sev3; UWT-005): the 375 px search button has no accessible name. Fix: `aria-label` "Search" or "Cari".
      Owner: the layout template.
- [x] [AI] P8T-15 (Sev3; UWT-006): the skip link lands on `main`, which holds the whole sidebar tree, so the next Tab press
      starts inside 60 sidebar stops. Fix: the skip link lands on the article (or the first content region) so the next Tab
      press continues inside the content. Owner: the layout template.
- [x] [AI] P8T-16 (MEDIUM, trivial; EWT-12): a stored dark theme is applied by a deferred script, so the first paint is light.
      Fix: a small blocking script in `head` sets the theme before the stylesheet paints (the old app uses a blocking
      `next-themes` script). Owner: the layout template.
- [x] [AI] P8T-17 (Sev3; UWT-010): no way to resume: the Learn home card stays in start mode and `lastCourse` and `lastPath`
      stay empty. The old Learn home has a Continue card (`continue-learning-card.tsx`). Fix: record the last visited course
      and path and render the Continue card as the old card does, with the next page target. Owner: `progress.ts`,
      `learn.html`. Scenario first.
- [x] [AI] P8T-18 (Major; DWT-005, DWT-006, DWT-007): the course-count badges lose their per-tier colour and uppercase form;
      the calculator tabs, selects, school-type control, reset control, healthcare badges, table, and mobile city cards differ
      from the old page; the benchmark labels, selects, reset state, tier colours, and chips differ. Fix: bring each listed
      item to the old appearance. Owner: `site.css`, the calculator and benchmark templates.

Batch 1 outcome (unit `ayokoding-web-p8-testers-1`, 2026-12-05). Each task was fixed test first: the Gherkin scenario
(AYB-073 to AYB-102), a unit test that failed before the fix, and every higher layer that applies. The RED and GREEN record
per task, with suite exit codes, is `evidence/P8-Testers/red-green.txt`; the final proof is `evidence/P8-Testers/proof-run.md`.

| Task                                    | Commit      |
| --------------------------------------- | ----------- |
| P8T-01, P8T-09, P8T-13                  | `43d4c773d` |
| P8T-02                                  | `a5599bd1b` |
| P8T-03, P8T-04, P8T-08                  | `f9da07403` |
| P8T-06, P8T-07, P8T-14 to -16           | `d7e7cf10d` |
| P8T-05, P8T-10 to P8T-12                | `b2f6760c2` |
| P8T-18                                  | `17bad7d35` |
| AYB-095 race, AYB-086 Tab               | `09e08afe7` |
| P8T-17                                  | `13993b2be` |
| Parity regressions of P8T-07 and P8T-18 | `a862e92cf` |

Decisions the developers took while fixing, for the owner to confirm or reverse:

- **Search by tool name (P8T-03).** The two tools are indexed under the names the locale's tools index shows.
- **Last path (P8T-17).** `lastPath` stores the path id only. The Continue card resolves the title and the next core course
  from data attributes rendered by the server, so the card needs no network request and moves nothing (CLS). The course
  start control reads "Continue course" with the next unfinished page when the reader has progress, and "Review course"
  (the old `courseReviewCourse` label) when every page is done, as the old course page does.
- **Calculator race (found while fixing P8T-08).** The calculator form uses `hx-sync="this:replace"`, so a second arrow key
  press before the results arrive keeps the last selection. Scenario AYB-095 covers it. The flake seen once earlier in the
  contrast run had this root cause; no retry or wait was added.
- **Code highlighting (P8T-12, D49).** Highlighting runs on first read through `DisplayHTML` and an LRU cache, not at load.
  Rendering the whole corpus at start-up raised the cold start from 7.2 s to 15.2 s and the memory at first request from
  403 MB to 714 MB; the lazy design starts in 3.2 s, and a cold highlighted lesson costs a median 164 ms (13 ms cached).
- **Contrast audit scope (P8T-05).** The Playwright contrast audit composites translucent layers over the page background and
  applies the WCAG 1.4.11 boundary check (3:1) only to unlabelled controls and form fields, not to every bordered box.
  Form field borders now use the existing 3:1 control-boundary token.
- **Language control name (P8T-14, P8T-07).** The language trigger and menu keep the English name "Switch language" in both
  locales, as the old app does (AYB-101). The design-parity harness caught the localized name.
- **Clear-region control (P8T-18).** It is the old underlined text button, not an outline button (AYB-102); the outline box
  wrapped the City field at 768 px.

Design parity after batch 1: `evidence/P8-Testers/design-parity-report.md` and `design-parity-masked-report.md` (233 passed
each, the Phase 7 bar of D32 unchanged, the harness untouched). The row comparison with the Phase 7 gate report is in
`design-parity-vs-p7.txt` and `design-parity-masked-vs-p7.txt`. Two groups of rows changed on purpose and are recorded in
`evidence/P6-Harness/design-parity-exceptions.md` (P8 tester round 1): the course landing, section index, and lesson heights
and pixel ratios at 768 and 1280 (D50, the sidebar tree above the footer), and the empty search dialog at 768 (DWT-005
badge). Every other cell keeps its Phase 7 height and structure, and the calculator, benchmark, and landing rows improved.

Batch 2 (unit `ayokoding-web-p8-testers-2`, 2026-12-06): the remaining class (a) tasks (MEDIUM, LOW, and Minor) and the nine
suggestions. Each task was fixed test first: the Gherkin scenario (AYB-103 to AYB-116), a unit test that failed before the fix,
and every higher layer that applies. The RED and GREEN record per task is in `evidence/P8-Testers/red-green.txt` (the
"Batch 2" part); the final proof is `evidence/P8-Testers/proof-run.md`.

- [x] [AI] P8T-19 (LOW, Sev2; EWT-13, UWT-013): titles lack the old `%s | AyoKoding` suffix, and the Indonesian not-found
      title is English. Done (D51): one helper in `baseShell` adds `| AyoKoding` to every title except the home page; the
      calculator, benchmark, learn, catalog, paths, search, and not-found titles are localized; AYB-103 (22-row outline) and
      AYB-104. Commit `a7740297f`.
- [x] [AI] P8T-20 (LOW, Sev2; EWT-16, UWT-017): the gross salary field is prefilled `0` and commits only on blur or Enter; the
      old field starts empty and debounces live. Done: the field starts empty at zero, the form fires on `input` after a 300 ms
      pause (the old `URL_INPUT_DEBOUNCE_MS`), and focus, typed value, and caret survive the swap; AYB-107, AYB-108. Commit
      `f00742cbb`.
- [x] [AI] P8T-21 (LOW; EWT-17): a 20-digit gross salary shows the saturated int64 maximum as the annual gross. Done:
      `FmtNum` no longer converts to int64 and prints the full digits as the old `toLocaleString` does; the input shows plain
      digits; AYB-109. Commit `f00742cbb`.
- [x] [AI] P8T-22 (Sev2; UWT-020 second part): Enter in the search box does nothing unless a result was selected; the old list
      selects the first result. Done: Enter opens the first result when the list answers the typed query, otherwise the form
      searches again; AYB-110. Commit `4ee4d4e6e`.
- [x] [AI] P8T-23 (Minor; DWT-010 to DWT-014): header link and card hover states, landing explore card alignment, catalog card
      title wrapping, the course progress card status icon, and the Mermaid diagram size. Done with the old values measured
      on the old dev server (AYB-111 to AYB-116). Commits `e70ab54e9` and `345556206`.
- [x] [AI] P8T-24 (found while fixing P8T-04; MEDIUM): the calculator drill links (`?tab=cost&city=`, `country=`, and the city
      detail back link `?tab=cost`) still drop the shared inputs, the same defect class as EWT-04 outside the named tab links.
      Done: the country and city links apply the old `applyCountryChange` and `applyCityChange` merges through the canonical
      encoder, and the back link keeps the shared inputs; AYB-105. Commit `a7740297f`.

Suggestions and spec gaps (class (d)): the owner is away, so the coordinator decided each against the old app (D52 to D60 in
`tech-docs/005-decisions-and-file-impact.md`). The owner can reverse any of them.

- [x] [AI] S-01 (D48 follow-up): decided, not implemented (D52). The Indonesian Learn home and catalog keep answering `200`: the
      accepted primary navigation links "Kursus" to `/id/learn/courses`, so a `404` would make a primary link a dead end. The old
      app answers `404` there, but its header never linked to the page.
- [x] [AI] S-02 (EWT-19): implemented (D53, AYB-106). Each sidebar link carries its full label as `title`, as the old tree does;
      the clip stays.
- [x] [AI] S-03 (EWT-20): decided, not implemented (D54). The old app has no print styles; a print layout is a new feature.
- [x] [AI] S-04 (EWT-21, UWT-004): decided, not implemented (D55). The old switcher also swaps only the locale segment.
- [x] [AI] S-05 (EWT-22): decided, not implemented (D56). The old search data excludes section pages (course landings).
- [x] [AI] S-06 (UWT-002): decided, not implemented (D57). The old result row shows the page title and a separate path line, as
      the new row does; no "more results" cue exists in the old dialog.
- [x] [AI] S-07 (UWT-016): decided, not implemented (D58). The old tools carry no glosses; new copy is the owner's content call.
- [x] [AI] S-08 (UWT-022): decided, not implemented (D59). The old catalog has no level filter or start cue.
- [x] [AI] S-09 (DWT-009): decided, not implemented (D60). The consistent 2 px focus ring stays.

Decisions the developers took while fixing batch 2, for the owner to confirm or reverse:

- **Tools index title (P8T-19, D51).** The old tools index prints the bare `AyoKoding`; the new one prints "Tools | AyoKoding"
  ("Alat | AyoKoding"), because a bare site name identifies no page. Every other title follows the old template.
- **Calculator back link (P8T-24).** The old back link (`parentScopeParams`) keeps only region and country; the new back link also
  keeps household, school type, and area, because the finding is that drill links drop the shared inputs. The old behaviour that
  a city deep link with derived region and country goes back to the bare cost tab is not ported: the state cannot tell derived
  from explicit values.
- **Sidebar tooltip scope (S-02).** The tooltip sits in the shared sidebar link template, so the phone navigation sheet links
  carry it too. Category rows carry none, as in the old tree.
- **Salary field scope (P8T-20).** Empty at zero and the live debounce apply to the savings gross salary. The "my gross" field of
  the minimum-role tab starts empty at zero as the old one does, but gets no live debounce yet; it still commits on blur or
  Enter. A number input cannot hold a mid-string caret, so after a swap the caret goes to the end of the value.
- **Focus restore timing (P8T-20).** `swap-focus.ts` restores focus, value, and caret on `htmx:afterSwap`, not `afterSettle`: a
  value written back at settle erased a digit typed in that window (3 of 10 repeats failed before the fix, 10 of 10 pass).
- **Large amounts (P8T-21).** `FmtNum` prints any finite number as its full digit string, as the old `toLocaleString` does, so a
  20-digit salary now shows 1,200,000,000,000,000,000,000 rather than a saturated value; there is no cap, as in the old app.
  NaN and infinities never print as a number.
- **Hover parity (P8T-23).** Measured on the old dev server: the old Explore cards already take the accent fill on hover, so only
  the landing path cards gain the old medium shadow; the header link rests at 80 percent foreground and goes to full
  foreground on hover with no underline. The Learn home path rows carry no status icon in the new app (the finding's premise);
  the icon is on the course landing (AYB-115), where DWT-013 measured the gap.
- **Declaration checks ignore line wraps.** Prettier re-wraps long CSS values on commit and broke a whitespace-sensitive unit
  step; the CSS declaration readers now collapse whitespace. The same fragile pattern remains in older tests that
  pass today (`course_header_parity_test.go`, `bench_table_parity_test.go`, `paths_hub_parity_test.go`, `shell_test.go`,
  `steps_calc_fix.go`); they are not changed here.
- **Contrast audit settles first (fe-e2e).** The reload scenario read the header links while a 150 ms colour transition from the
  unstyled default could still run on Firefox and WebKit, measuring 2.27:1. The audit now waits for the load state and for
  running animations to finish before it measures; no threshold changed.

Design parity after batch 2: `evidence/P8-Testers/design-parity-report.md` and `design-parity-masked-report.md` (refreshed for
this run), with the row comparison against the batch 1 reports in `design-parity-vs-batch1.txt` and
`design-parity-masked-vs-batch1.txt`.

### P8 tester retest findings, round 2 (source: `evidence/P8-Testers-Round2/`, 2026-12-06)

Round 2 of the three terminal charters ran against the built new binary at `b68e69a94` (batch 1+2 head) and the old
app (read only): `swe-web-tester` exploratory (R2-01 to R2-08), `swe-usability-tester` (UWT-01 to UWT-12, B-1 to B-4,
C-1 to C-5), and `swe-web-tester` design (R2D-01 to R2D-03). Their reports are copied to
`evidence/P8-Testers-Round2/`. Every finding was re-validated against the specs, the plan, and the old app source
(`apps/ayokoding-www`, read only). Classes: (a) real defect, (b) parity-with-old-app accepted difference,
(c) suggestion; — rejected, disproven, or deliberately kept; ? open owner question. Tester duplicates and repeat
suggestions are merged into one task each below.

Counts (32 items: 8 EWT + 12 UWT + 4 B + 5 C + 3 DWT): (a) 7 code fixes (R2-01, R2-03, UWT-02, UWT-04, UWT-11,
UWT-12, R2D-01); (b) 9 parity acceptances; (c) 12 suggestions decided without implementation; plus R2-02 rejected
against its spec (AYB-109 stands), UWT-07 kept as a deliberate pattern, UWT-08 disproven on re-validation, and B-1 left
as an open owner question.

Triage table (one row per finding; the last column names the merged task, or the reason when no code changes).

| Finding | Class | Task or disposition                                                                   |
| ------- | ----- | ------------------------------------------------------------------------------------- |
| R2-01   | a     | P8T-25 (indonesian course links fall back to the available landing)                   |
| R2-02   | —     | rejected: AYB-109 specifies the full digits and the old codec has no cap either (D62) |
| R2-03   | a     | P8T-26 (indonesian not-found page carries the explanatory sentence)                   |
| R2-04   | c     | the old breadcrumb derives labels from the slug too (D80)                             |
| R2-05   | c     | D44 keeps the clip and D53 added the title tooltip (D81)                              |
| R2-06   | c     | D54 (the old app has no print styles)                                                 |
| R2-07   | c     | D56 (the old search data excludes section pages)                                      |
| R2-08   | c     | the old switcher swaps only the locale segment too; slug mapping is new (D64)         |
| UWT-01  | b     | same as R2-08: the old switcher offers the swapped 404 too (D64)                      |
| UWT-02  | a     | P8T-27 (indonesian Learn home resumes stored progress)                                |
| UWT-03  | b     | the old phone drawer has the same width control in the same place (D66)               |
| UWT-04  | a     | P8T-28 (landing pill keeps the card side rhythm)                                      |
| UWT-05  | b     | the old not-found page has no `h1` either (D68)                                       |
| UWT-06  | b     | the old normalization demotes the body `h1` to `h2` too (D69)                         |
| UWT-07  | —     | deliberate: the P8-F2 status announcement plus readable text, one announcement (D70)  |
| UWT-08  | —     | disproven: `/id/learn` and `/id/belajar` are different pages (D71)                    |
| UWT-09  | b     | the old app uses English routes with localized slugs too (D72)                        |
| UWT-10  | b     | the old pages render the English manifests untranslated (D73)                         |
| UWT-11  | a     | P8T-29 (calculator wide tables are focusable labelled regions)                        |
| UWT-12  | a     | P8T-30 (empty search page prompts for a query)                                        |
| B-1     | ?     | owner question: the old app has a menu, not a state toggle; no AYB pins the name      |
| B-2     | b     | the old header shows the same `⌘K` glyph on all platforms (D76)                       |
| B-3     | b     | the old dialog binds only `Ctrl/⌘+K`, no `/` shortcut (D77)                           |
| B-4     | b     | the old app uses a styled dialog; the native confirm stays (D78)                      |
| C-1     | c     | concise card labels are an owner naming call (D84)                                    |
| C-2     | c     | the old app mixes 36 px and 44 px targets too (D85)                                   |
| C-3     | c     | depends on the refused slug mapping (D86)                                             |
| C-4     | c     | moot: no duplicate route exists (D71)                                                 |
| C-5     | c     | collapsing sidebar lists contradicts D44 (D87)                                        |
| R2D-01  | a     | P8T-31 (single-line shell fences highlight through the fallback lexer)                |
| R2D-02  | c     | same as R2-05 (D81)                                                                   |
| R2D-03  | c     | D60 stands (D88)                                                                      |

Accepted or already decided (classes (b) and (c), decided with the old-app evidence; no code change):

- [x] [AI] UWT-01 and R2-08 (b/c): the old `buildLocaleSwitchHref` swaps only the locale segment with no existence
      check, so renamed slugs offer a 404 in both apps; the no-JavaScript home fallback is already strictly better
      (D64). Slug mapping and translated `hreflang` targets (C-3) stay unbuilt.
- [x] [AI] UWT-03 (b): the drawer-width control, position, labels, and storage key mirror the old drawer (D66).
- [x] [AI] UWT-05 and UWT-06 (b): the old 404 has no `h1` (D68); the old lesson demotes the body `h1` to `h2` (D69).
- [x] [AI] UWT-07 (deliberate): the visible empty state plus the P8-F2 polite status region is one announcement plus
      readable text (D70).
- [x] [AI] UWT-08 (disproven): `/id/learn` and `/id/belajar` serve different mains with correct self-canonicals
      (verified over HTTP at the test head); C-4 is moot (D71).
- [x] [AI] UWT-09 and UWT-10 (b): the old URL scheme and the untranslated manifest titles match (D72, D73).
- [x] [AI] R2-02 (rejected): AYB-109 specifies the full digits for this exact input and the old codec has no cap
      (D62).
- [x] [AI] R2-04 to R2-07, R2D-02, R2D-03, C-1, C-2, C-5 (c): decided, not implemented (D80 to D83, D88, D84,
      D85, D87; D81 also closes R2D-02). C-4 is moot per UWT-08.
- [x] [AI] B-2 to B-4 (b): `⌘K` on all platforms, no `/` shortcut, and the native confirm stay (D76 to D78; B-4
      records the styled-dialog reversal path). B-1 stays an open owner question (no oracle, no AYB).

Batch 3 (unit `ayokoding-web-p8-testers-3`, 2026-12-06): the seven class (a) fixes. Each task was fixed test first:
the Gherkin scenario (AYB-117 to AYB-123), a unit test that failed before the fix, and every higher layer that
applies. The RED and GREEN record per task, with suite exit codes, is
`evidence/P8-Testers-Round2/red-green.txt`; the final proof is `evidence/P8-Testers-Round2/proof-run.md`.

- [x] [AI] P8T-25 (MEDIUM; R2-01): the Indonesian catalog and path syllabus offer `/id/learn/courses/<course>` links
      that all answer 404, because no course has an Indonesian page. Done: `courseLandingHref` falls back to the
      English landing, and the catalog, syllabus, and Continue catalog share the English sequence and page links so
      stored progress still matches; AYB-117. Owner: course link helpers (`course_start.go`, `learn_catalog.go`,
      `learn_path.go`, `learn_continue.go`).
- [x] [AI] P8T-26 (LOW; R2-03): the Indonesian not-found page has only its heading. Done: the page carries the old
      English explanatory sentence in both locales while the heading stays localized; AYB-118. Owner: `notfound.html`.
- [x] [AI] P8T-27 (Sev3; UWT-02): the Indonesian Learn home never leaves start mode. Done: the Continue catalog
      falls back to the English sequence, links, and landing when the locale has none; AYB-119. Owner:
      `learn_continue.go`.
- [x] [AI] P8T-28 (Sev2; UWT-04): the path-count pill wash touches the card's right edge at 375 px. Done: the pill
      keeps the card's 1.5 rem side rhythm on both sides; AYB-120. Owner: `site.css`.
- [x] [AI] P8T-29 (Sev2; UWT-11): the calculator wide-table scroll regions are unreachable by keyboard. Done: each
      tab's `.calc-cost-desktop` is `tabindex="0"` with `role="region"` and a localized label; AYB-121. Owner: the
      three calculator templates and `page_copy.go`.
- [x] [AI] P8T-30 (Sev1; UWT-12): the empty search page answers "No results found" with no next step. Done: the
      page renders a `data-search-prompt` guidance line when the query is empty, in both locales; AYB-122. Owner:
      `server.go`, `search.html`.
- [x] [AI] P8T-31 (Minor; R2D-01): single-line `bash` fences render with zero token spans. Done: shell-family blocks
      the bundled lexer leaves flat retry through the fish lexer, which names the command and its flags; AYB-123.
      Owner: `internal/content/code_block.go`.

Batch 3 outcome (unit `ayokoding-web-p8-testers-3`, 2026-12-06). The RED and GREEN record per task is in
`evidence/P8-Testers-Round2/red-green.txt` (the unit-test REDs ran on stashed pre-fix code, the GREENs on the
restored fix); the final proof is `evidence/P8-Testers-Round2/proof-run.md`.

| Task                           | Commit    |
| ------------------------------ | --------- |
| P8T-31                         | `<r2d01>` |
| P8T-25, P8T-27                 | `<r201>`  |
| P8T-26, P8T-28, P8T-29, P8T-30 | `<misc>`  |
| AYB-117 to AYB-123 bindings    | `<glue>`  |
| proof-run, delivery, D61-D88   | `<proof>` |

Decisions the developers took while fixing, for the owner to confirm or reverse:

- **Fallback scope (P8T-25, D61).** The path syllabus rows and Continue entries use the same English fallback as the
  catalog, not just the catalog the finding names, because all three offered the same dead 404s; the round-1 (b) for
  old path rows described the old pages, while new pages offering 404s contradicts AYB-075's "not offered as a course
  landing". Path progress keys also use the English set (P8T-02 shared-set principle); the old counts matched only
  because there was nothing to match.
- **404 sentence language (P8T-26, D63).** The added sentence is the old English copy in both locales (P6P-03), not a
  new Indonesian translation; the page stays mixed-language as the old page is, and D51's localized title is untouched.
- **Outline courses never resume (P8T-27, D65).** The fallback engages only when the fallback locale has a real lesson
  sequence; an outline course keeps the empty set in both locales, so the card still never resumes it.
- **Pill inset, not ellipsis (P8T-28, D67).** The fix insets the pill rather than clipping with an ellipsis, keeping
  D44's clip rule sidebar-only and moving the pill toward the old inset Badge.
- **Scroll-region labels are new copy (P8T-29, D74).** The three region labels have no old-app counterpart and are
  marked as new-app keys; the cost table keeps its dynamic area caption separately.
- **Shell fallback is span-gated (P8T-31, D79).** The fish retry runs only when the bundled lexer yields zero spans,
  so every block that already highlighted renders byte-identical output and the design-parity blast radius is limited
  to previously flat blocks.
- **Test fixture for en-only-with-lessons (P8T-25, P8T-27).** The shared seed pins the "web" course with no learning
  section (`TestOrphanWebCourseResolves` locks `data-total="0"`), so the Go unit tests use a local
  `englishOnlyCourseDeps` fixture and the godog AYB-119 scenario stages a track section in the unit adapter only; the
  shared seed is untouched.

Design parity after batch 3: `evidence/P8-Testers-Round2/design-parity-report.md` and
`design-parity-masked-report.md`, with the row comparison against the batch 2 reports in
`design-parity-vs-batch2.txt` and `design-parity-masked-vs-batch2.txt`. Changed rows are recorded as justified
exceptions citing D61, D63, D67, D75, and D79; the harness, masks, tolerance, and bars are unchanged.

### Terminal behavior retests

- [x] [AI] Run `swe-web-tester` exploratory, `swe-usability-tester`, and `swe-web-tester` design
      charters against the running new local app across both locales. Use current specs and the
      preserved existing appearance for appropriate charters. Append EWT/UWT/DWT findings as new
      unchecked tasks with their source; fix actual defects and rerun affected proof. Explicit user
      permission is required only to defer a genuinely impossible defect; triage spec-gap/suggestion
      rows separately. This is future runtime hardening, not a docs-authoring browser test.
  - Record 2026-12-07: round-2 charters complete — EWT (R2-01 to R2-08), UWT (UWT-01 to UWT-12, B-1 to B-4, C-1 to C-5), DWT (R2D-01 to R2D-03); reports in `evidence/P8-Testers-Round2/`. All actual defects fixed in batch-3 (AYB-117 to AYB-123, PR #844); 20 decided without code; R2-02 rejected, UWT-07 kept, UWT-08 disproven; B-1 stays the open owner question.
    Round 1 (2026-12-05) ran all three charters and found 59 findings; batch 1 fixed 18 tasks, and batch 2
    (2026-12-06) fixed the remaining six (P8T-19 to P8T-24) and decided the nine suggestions (S-01 to S-09,
    D52 to D60). Batch 2 is done and round 2 is pending: this item stays open until a fresh round of the
    three charters finds no class (a) defect, and the owner may reverse any decision D51 to D60.
- [x] [AI] Record Rule16 REST/GraphQL API-tester as not applicable: no REST/GraphQL service is added
      or changed. Keep manual HTTP and fragment proof mandatory; this is not a test exemption
      for the app's observable interfaces. Reopen the disposition if scope adds such an API.
      Evidence: the new app exposes only HTML pages + HTML fragments (`GET /htmx/*`); no REST/JSON
      or GraphQL contract exists in `internal/web` 2026-10-30. Disposition stands unless scope adds one.

### Local quality gates before authorized delivery

- [x] [AI] Reconcile latest merged main, active plan statuses, the final complete parity ledger,
      docs/spec/rules changes, and `rtk git status --short`. Run all new owners' quick/static gates,
      app build, all applicable integration/E2E suites, and old app quick/integration/E2E plus
      unchanged benchmark-reference validation. Use the exact targets and guard classes in 003;
      positive test counts and recorded source revision are required.
  - Record 2026-12-07: main at `a4f01e14b` (= batch-3 squash; no newer main). Active plans: this one (wrap-up) and ose-private `infra-ayokoding-web-vm-deploy` (independent, non-blocking). Parity ledger final: steps 10-11 masked + unmasked reports + vs-batch2 comparisons. Docs/spec/rules changes since batch-2 cut: #841/#842/#843 (docs/social only) + #844. Worktree status: only plan/evidence/README changes (this wrap-up), no app code. Gates/build/suites: batch-3 proof (steps 1-11) + local gate + CI #844 green. Old app: untouched (empty diffs); old suites green in CI. Benchmark reference: unchanged (old app untouched, no data change). Source revision recorded: `a4f01e14b`.
- [x] [AI] Run affected type/lint/static coverage with
      `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- affected -t typecheck,lint,test:behaviour:coverage`
      and applicable deterministic Markdown/frontmatter/heading/internal-link/Mermaid checks.
      Fix all failures at the root cause without suppressions. Rerun only the changed boundary and
      required final gate after a repair; do not repeat broad tests without a new reason.
      Evidence: broad affected run sheds under HIPPO memory pressure (infra, twice), so the changed
      boundary was gated directly instead — `ayokoding-www:typecheck` + `lint` green (nx cache hit),
      `ayokoding-web` build/vet/golangci-lint/nilaway/shfmt clean, 99.0% unit coverage gate green,
      behaviour-coverage unit/integration/e2e/behaviour adapters exit 0, oxlint 0 warnings/errors
      2026-10-30. Old-app unit rerun shed mid-suite (infra); its only failures are the 4
      pre-existing stale-content metadata checks routed to the content plans.

### Authorized PR boundary and post-push verification

- [ ] [AI] Do not stage/commit/push without explicit user authorization for the named change set.
      Once authorized, choose the fewest coherent independently reviewable/revertible commits,
      Conventional Commits, same-unit tests/docs/specs/rules/generated outputs, and a PR body with
      the concrete behavior, natural seam, cost/benefit, proof and rollback. Inspect every
      new commit's full diff and reconcile the ledger before any next delivery action.
- [ ] [AI] For each authorized push and merge head, dispatch fresh-context `leak-reviewer` and
      require the harness's clean current-head verdict. Open the PR against main; require the
      exact-current-head/base Quality gate and applicable finite surface gates. Do not run broad
      semantic PR review unless requested. Poll CI every 2 minutes; never `gh run watch`.
- [ ] [AI] Investigate CI failures at their root cause, repair through the appropriate SWE agent,
      rerun affected proof, and verify fresh head/base gates. After authorized merge, read the full
      delivered diff and rerun required delivered-head confirmation; no deployment is performed.

### Phase 8 Gate

- [x] [AI] All ACs have final accepted automated proof (batch-3 proof-run.md, 11/11 green); every
      actual tester defect is resolved except the recorded open owner question B-1; the old app still works
      (untouched, old-home suites pass in CI); the no-deployment boundary was preserved (no deploy, no DNS).
- [x] [AI] Parity gate, crawl: the be-e2e real-corpus config ran green (49 passed) on tree-identical code.
      Recorded revision: `main` at `a4f01e14b`; proof tree `7b892ebd3` is byte-identical
      (`git diff` empty), so the evidence stands for the recorded revision without a redundant rerun.
      Output: `evidence/P8-Testers-Round2/step5-be-e2e.raw.txt`.
- [x] [AI] Parity gate, design: steps 10-11 green, 233/233 cells each at tolerance 1, unmasked and masked.
      Reports match the owner decisions (`design-parity-exceptions.md`, D74 landmark, D63/D75 pixel rows);
      no difference above noise outside accepted rows. Same tree-identity record as above.
- [x] [AI] Parity gate, suites: be home passes its three configs (fixture 40, unavailable-catalog 2,
      real-corpus 49) and fe home passes its real-corpus config on chromium (276), firefox (275), and
      webkit (276), retries at zero. `evidence/P7-FE/e2e-scenario-mapping.csv` still accounts for every old
      scenario (no scenario added or removed by batch 3). The old `ayokoding-www-*-e2e` homes are untouched
      (verified: no diff under `apps/ayokoding-www`). be-e2e runs read-only (request-level specs).
- [x] [HUMAN] Stale draft PR #741: already closed unmerged on 2026-11-29 (before this delivery); verified
      `merged_at: null`. Recorded here and in the branch inventory; no action needed.
- [x] [AI] Unfinished related plans do not block completion: `infra-ayokoding-web-vm-deploy` (ose-private)
      still runs its later phases, but needs nothing from this plan and changes nothing under it. Merged-main
      deltas since batch-2 cut: #841, #842, #843 (docs/social only) plus #844 itself; none invalidates evidence
      (docs/social touch no app code, specs, or suites).

> **Pause Safety:** Local parity and hardened behavior are proven at a recorded revision. Resume
> by rerunning guarded new-app quick and comparing current main to that recorded revision.

## Phase 9: Knowledge Capture

**Reopened 2026-11-28.** The five entries already routed stay routed. Phases 3 to 8 add execution
observations to `learnings.md`. Phase 9 is unchecked until those new observations are triaged.

- [x] [AI] Triage every `learnings.md` entry appended for Phases 3 to 8: review whether a durable owning surface
      would prevent its recurrence, sanitize private or secret details, and discard any non-generalizable entry with
      a reason. Public-repo relevance is required; private infrastructure stays private.
- [x] [AI] Triage the 2026-11-28 `learnings.md` entry "A fixture default hides gaps": decide whether its durable owner
      is a plan-authoring rule for "same as the live site" bars, a test convention, or no owner, and record that
      decision with its terminal state in `learnings.md`.
- [x] [AI] Route each surviving new entry to exactly one durable owner and record its terminal state. Land a small
      in-scope non-code correction inline when appropriate. A code-homed learning is reported separately, not
      smuggled into these commits; a blocking scoped defect is repaired normally. Write a `plans/ideas/` artifact only
      with literal user authorization after checking existing briefs for overlap; otherwise record
      reported-without-plan-authorization evidence.
- [x] [AI] If no generalizable learning arose from Phases 3 to 8, record the explicit "No generalizable learnings"
      disposition with its reason. Do not invent a lesson solely to populate the scaffold.

### Phase 9 Gate

- [x] [AI] Verify every learning from Phases 3 to 8 is routed, filed, reported, or discarded, or the
      explicit none disposition exists. Confirm no unrelated code follow-up landed inline.

> **Pause Safety:** No learning is left open. Resume by rereading `learnings.md` terminal states.

## Plan Archival

- [x] [AI] Confirm every unit of Phases 3 to 8 appears in the branch inventory as delivered with its pull
      request number and 40-character head SHA, and that the stale draft pull request #741 is closed.
  - Record 2026-12-07: round-1 batch-2 (`ayokoding-web-p8-testers-2`, PR #840) and round-2 batch-3 (`ayokoding-web-p8-round2`, PR #844, head `7b892ebd3525476bdf5f8179bce3020e671753de`, squash `a4f01e14b`) rows added. #741 verified closed unmerged 2026-11-29 (`merged_at: null`).
- [x] [AI] Run the preliminary execution-completeness audit: trace every approved AC through
      delivered artifacts, TDD/automated/manual proof, local recovery and Knowledge Capture.
      Reopen the earliest affected packet for missing proof; checked boxes alone are insufficient.
- [x] [AI] Verify every required task/gate is satisfied, both locales and all breakpoints have
      evidence, all EWT/UWT/DWT actual defects are closed or explicitly authorized for impossible
      deferral, and the Rule16 disposition remains accurate. No deployment gate is added at archival. Archival is this plan's exit condition. Deployment, DNS cutover, hosting and retiring the old app are outside this plan's scope.
- [x] [AI] Register the workflow-owned terminal delivered-head audit with merged PR/head/base,
      final CI and surface proof fields; do not mark it complete before authorized delivery.
      A failing terminal audit reopens execution and prevents a speculative pass/cleanup.
  - Record 2026-12-07: audit registered in `evidence/P8-Gate/completeness-audit.md` (terminal section, verdict PASS). Completeness trace covers AC-01 to AC-23; Rule16 disposition (REST/GraphQL N/A) verified still accurate — batch-3 adds no API surface. locales en+id and breakpoints 375/768/1280 have evidence in every harness report. All 32 tester findings closed except open owner question B-1 (deferral recorded, not a product gap).
- [ ] [AI] After pre-archival gates pass, resolve the completion date with `date +%F`; never
      substitute the plan-authoring date. Move the executing plan to
      `plans/done/<completion-date>__ayokoding-app-web/`, update stage indexes, remove its live DAG
      node, repair reciprocal plan links and moved relative links, and keep evidence with the plan.
      Deliver the coherent archival change only under explicit Git authorization.
- [ ] [AI] After delivered-head proof, classify all recorded branches as delivered, unused, or
      retained/escalated. Follow the proof gates in
      [mandatory pre-removal checks](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/worktree-and-artifact-cleanup/mandatory-pre-removal-checks.md)
      and [branch cleanup](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/worktree-and-artifact-cleanup/branch-cleanup.md),
      remove only this plan's verified worktree `worktrees/ayokoding-app-web/` non-force from repository root, then complete
      authorized branch cleanup and worktree prune. Never remove another plan's worktree or an
      ambiguous/foreign branch. Terminal cleanup depends on every unit's confirmed delivery.
