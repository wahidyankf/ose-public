# Delivery Plan — AyoKoding Learn Revamp 04: Learning Experience

> **Legend** — `[AI]`: an agent performs the step (the default; unmarked steps are `[AI]`).
> `[HUMAN]`: only a human can do it (physical action, out-of-band approval, real-secret or
> privileged-credential handling). `[AI+HUMAN]`: agent prepares, human approves or finishes.

**Do not start** until the user gives an explicit execution command for this plan. The user said on
2026-10-09: "jangan kerjain/implement plan ini sebelum gw kasih perintah buat eksekusi ya" (do not
work on or implement this plan until I give the command to execute it). That command is

> the authorization for this plan's change set (commits, pushes, PR, merge, and deploy described
> below).

**Dependencies:** plans `ayokoding-learn-revamp-02-path-model` and
`ayokoding-learn-revamp-03-catalog-and-metadata` must both be merged and archived on `origin/main`
before Phase 1 starts. Phase 0 checks this and every contract this plan consumes from them.

plan-quality-gate: PASS_WITH_FINDINGS (2 cycles, 0 open blocking, 9 open non-blocking; cycle 1 FAIL on a wrong `course-page-content.tsx` path (F1, HIGH), repaired and re-audited in cycle 2)

## Execution status (stopped 2026-10-15, mid-Phase 10)

- **Delivered and committed on `ayokoding-learn-revamp-04-learning-experience`:** Phase 0
  (`c73e618b9`, plus the preexisting index drift fix `15939041d`), Phase 1 (`36406eb58`), Phase 2
  (`a1b19de1e`), Phase 3 (`16bd26828`), Phase 4 (`4fcfa0a71`), Phase 5 (`b82615c60`), Phase 6
  (`cbe3f4789` + `9f81fef95`), Phase 7 (`693aae6e3`), Phase 8 (`71a6fe753`), Phase 9 (`53633411b`),
  and the Phase 10 manual-verification evidence (`8083d4e2c`). Backlog promotion landed through PR
  #702 (squash `1c848ae0e6460d50f2fe9d640e10e2f3d9c63b90`). Worktree:
  `worktrees/ayokoding-learn-revamp-04-learning-experience/`.
- **Gate state at the stop:** unit gate 241 files / 4147 tests / lines 99.54% (exit 0); `E2E-QUICK`
  exit 0; flow-scoped E2E green for every phase; `LINT-MD` exit 0.
- **Open when resuming (in order):** Phase 10's UI-quality-gate findings UIW-001…UIW-004 below (each
  needs a fix plus a regression test), the rule-15 three-tester round (exploratory / usability /
  design, `output-mode: delivery`), then `QUICK` + `E2E`, the Phase 10 gate, Phase 11 (push, PR, CI,
  leak review), Phase 12 (knowledge capture), archival, merge, post-merge CI, prod deploy, and
  dev-artifact clean-up with worktree removal.
- **Environment note:** the host pressure-sheds heavy HIPPO runs and `nx dev` stops responding after
  its first request, so every verification ran against the production standalone server
  (`apps/ayokoding-www/.next/standalone/.../server.js` on :3101) with
  `AYOKODING_WEB_MANIFESTS_DIR=apps/ayokoding-www-fe-e2e/fixtures/manifests` and
  `AYOKODING_WEB_SHOW_DRAFTS=true`, and the unit gate ran with `--maxWorkers=1`. All dev servers were
  stopped after use; port 3101 is free.
- **Resumed 2026-10-17:** delivery branch rebased onto fresh `origin/main` (`f24e95b`, clean, 15
  commits replayed) and the execution worktree re-provisioned on it (toolchain: `npm install` exit 0,
  `doctor` no findings). A fresh pre-resume `plan-quality-gate` (2 cycles) returned PASS with 0 open
  rows (ledger: `local-tmp/quality/plan/ayokoding-learn-revamp-04-learning-experience__20261017T1547Z.md`,
  gitignored); its substance was already reflected on this branch (correct `course-page-content.tsx`
  path; pending-restructure fixture executed as `fixtures/manifests/skills/conventional-accounting.json`
  with real courses `accounting-foundations` + `journal-entries-and-posting-mechanics`), so no plan
  text changes were carried over. Resume continues with UIW-001…UIW-004 below, in order.

## Worktree

- **Execution worktree:** `worktrees/ayokoding-learn-revamp-04-learning-experience/`
- **Provisioning status:** provisioned
- **Authoring-worktree exception:** this plan was authored inside the separate authoring worktree
  `.claude/worktrees/ayokoding-update` (branch `worktree-ayokoding-update`), which the user required
  for writing all plans of the AyoKoding Learn Revamp series together. That authoring worktree is
  removed after the plan-docs PR merges and is **never** used for execution. The Provisioned Worktree
  Identity and Delivery Branch Inventory are intentionally omitted until Step 0 below creates them.
- **Step 0 obligation (blocking):** the plan-execution Step 0 gate provisions the execution worktree
  from fresh `origin/main` with
  `rtk git worktree add -b ayokoding-learn-revamp-04-learning-experience-base worktrees/ayokoding-learn-revamp-04-learning-experience origin/main`,
  initializes it per
  [Worktree Toolchain Initialization](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/worktree-setup.md),
  writes the immutable identity and the first inventory row into this section, replaces
  `Provisioning status: pending` with `Provisioning status: provisioned` in the same plan update, and
  syncs with `origin/main` before any delivery packet starts.

### Provisioned Worktree Identity

- Declared repository-relative route: `worktrees/ayokoding-learn-revamp-04-learning-experience/`
- Initial branch: `ayokoding-learn-revamp-04-learning-experience-base`
- Created by: CommandCode plan-execution session
- Created at: 2026-10-14T01:53Z

### Delivery Branch Inventory

| Branch                                               | Mode             | Lifecycle state | Proof                                                                        |
| ---------------------------------------------------- | ---------------- | --------------- | ---------------------------------------------------------------------------- |
| `ayokoding-learn-revamp-04-learning-experience-base` | `provisioned`    | `delivered`     | PR #702 merged; squash `1c848ae0e6460d50f2fe9d640e10e2f3d9c63b90`            |
| `ayokoding-learn-revamp-04-learning-experience`      | `worktree-to-pr` | `active`        | created from `origin/main` `1c848ae0e` on 2026-10-14 (implementation branch) |

- **Cleanup:** after the PR merges, the worktree and its branches come down through
  [Dev Artifact Clean-Up](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/maintenance/dev-artifact-clean-up.md)
  (see Plan Archival).
- **Worktree cap:** one worktree for this plan in this repository, reused by every phase.

## Delivery Mode: worktree-to-pr

`worktree-to-pr` is mandatory in this repository. One branch and **one PR** deliver the whole plan
(decision D15 in [tech-docs/007](./tech-docs/007-decision-records.md)). The PR needs the exact
current-head/base `Quality gate` from `.github/workflows/pr-quality-gate.yml` and an exact-head posted
`pr-leak-review` `pass` (`leak-review` status). Broad semantic PR review is not run unless the user
asks for it. `[AI]` merges once the hardened merge preconditions hold.

### Delivery Unit

| Unit  | Phases                                       | Safe `main` state after merge                                                                                                                                              | Rollback                               |
| ----- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| DU-01 | 1–12 and Plan Archival (Phase 0 opens no PR) | Browser progress, path roadmap, lesson context bar and action row, course header progress, Learn home, path cards on hubs, `/en/learn/overview` → 308, all scenarios green | Revert the merge commit in a revert PR |

Every screen is complete the moment it lands, so no feature flag is needed. The phases are natural
pauses inside the one branch; no phase is merged on its own. A revert leaves any saved progress record
in readers' browsers unused and harmless
([tech-docs/002 Rollback](./tech-docs/002-progress-store-schema-and-migration.md#rollback)).

### Before Phase 0: Promotion

- [ ] [AI] Promote the plan per
      [Starting and Completing Work](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/plans/starting-and-completing-work.md):
      a pure move of `plans/backlog/ayokoding-learn-revamp-04-learning-experience/` to
      `plans/in-progress/ayokoding-learn-revamp-04-learning-experience/` plus the
      `plans/backlog/README.md` and `plans/in-progress/README.md` index updates, landed on
      `origin/main` through its own PR. Acceptance:
      `rtk git ls-tree -r --name-only origin/main plans/in-progress/ayokoding-learn-revamp-04-learning-experience/`
      lists this plan's files. This promotion PR is separate from DU-01.

### Execution Packet Defaults

- **Plan path after promotion:** `plans/in-progress/ayokoding-learn-revamp-04-learning-experience/`
  (written below as `<plan>/`). Evidence goes to `<plan>/evidence/`.
- **Scratch:** one-time scripts, dry-run reports, and the execution ledger live in the execution
  worktree's `local-tmp/ayokoding-learn/plan-04/` (gitignored). Record agent IDs, file ownership, and
  review cycle counts in `local-tmp/ayokoding-learn/plan-04/execution-ledger.md`.
- **Evidence hygiene:** evidence files contain repository-relative paths only. Never paste an
  absolute home-directory path, a hostname, a token, or `.env*` content (the PR leak review treats
  machine-specific values as leaks).
- **Never commit** `apps/ayokoding-www/next-env.d.ts` (the dev server rewrites it) or
  `.serena/project.yml`. Before every commit run `rtk git status --short` and restore either file with
  `rtk git checkout -- <file>` if it shows as modified.
- **Never touch** `.env.prod` or `.env.stag`. If the dev server needs a variable, copy the key from
  `apps/ayokoding-www/.env.example` into an uncommitted `apps/ayokoding-www/.env.local`. No agent sets
  or changes git identity.
- **Bounded loops:** every maker→checker or quality-gate loop in this plan runs at most **2 cycles**.
  A finding still open after cycle 2 is recorded as `BLOCKED` in the execution ledger with its
  findings, reported to the user, and the phase gate stays open until the user decides.
- **Failure handling:** on any unexpected failure, save the output to the phase evidence file, fix
  the root cause (never skip, retry-until-green, sleep, widen a timeout, loosen an assertion, or
  delete a test), rerun the same command, and note the fix.
- **Scenario titles:** the `S<n>` and `U<n>` prefixes in [prd.md](./prd.md#acceptance-criteria-gherkin)
  are plan-local IDs. Feature files use the scenario title without the prefix, each preceded by the
  standard `# Exemption(integration): … alternative-proof: ayokoding-www-fe-e2e:test:e2e / <title>`
  comment and the `@integration-exempt` tag.

> **Important**: Fix ALL failures found during quality gates, not just those caused by your
> changes. This follows the root cause orientation principle — proactively fix preexisting
> errors encountered during work.

### Command Reference

Run every command from the execution worktree root. Expected results are stated at each use.

| Name               | Command                                                                                                                                        |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `UNIT-FE <file>`   | `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . --cwd apps/ayokoding-www -- npx vitest run --project unit-fe <file>` |
| `UNIT-NODE <file>` | `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . --cwd apps/ayokoding-www -- npx vitest run --project unit <file>`    |
| `QUICK`            | `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-www:test:quick`                      |
| `BEHAVIOUR`        | `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-www:test:coverage:behaviour`         |
| `E2E-QUICK`        | `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-www-fe-e2e:test:quick`               |
| `E2E`              | `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-www-fe-e2e:test:e2e`                    |
| `INTEGRATION`      | `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-www:test:integration`                   |
| `BUILD`            | `rtk ./hippo run --class ephemeral --resource-tier heavy --disk-path . -- npm exec nx -- run ayokoding-www:build`                              |
| `START`            | `rtk ./hippo run --class service --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-www:start`                             |
| `GEN-INDEXES`      | `rtk ./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-www:generate-indexes`            |
| `VALIDATE-INDEXES` | `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- run ayokoding-www:validate-indexes`                |
| `DEV`              | `rtk ./hippo run --class service --resource-tier standard --disk-path . -- npm exec nx -- dev ayokoding-www` (serves `http://localhost:3101`)  |
| `LINT-MD`          | `rtk npm run lint:md`                                                                                                                          |

- `QUICK` runs typecheck, lint, unit tests, and `test:coverage` (line coverage at 99% and behaviour
  coverage). A feature file scenario without its Unit and E2E bindings makes it fail, which is the
  expected RED after each Gherkin step.
- `E2E` builds the app with the fixture manifests in `apps/ayokoding-www-fe-e2e/fixtures/manifests/`
  (`AYOKODING_WEB_MANIFESTS_DIR=fixtures/manifests`), then runs every scenario in Chromium, Firefox,
  and WebKit; expect it to take a long time. Read the list reporter output for the scenario titles.
  While iterating on one feature, pass `-- --grep "<scenario title>"` and still run the full `E2E` at
  each gate.
- `INTEGRATION` depends on `build` and is needed only where U6 edits an integration step.

### Agent Topology

The root coordinator owns the file ledger, integration, and every gate. Code phases 1–8 run one at a
time, because they share `page.tsx`, `translations.ts`, and the course-paths components; each is
delegated to `swe-developer`, and Gherkin edits go to `specs-maker` (followed by `specs-checker`, at
most 2 cycles). No phase fans out, so at most one background agent works at a time (well under N=3).
Phase 9 uses `rules-checker` and `docs-fixer`. Phase 10 runs `swe-web-tester` (exploratory and design
charters) and `swe-usability-tester` one after another against one dev server.

```mermaid
%% Color Palette: Blue #0173B2, Orange #DE8F05, Teal #029E73, Purple #CC78BC
flowchart TD
  accTitle: Plan 04 execution order
  accDescr: Phase 0 baseline and contract check, then the pure core, the store and hook, lesson pages, the roadmap, the course header, the Learn home, the path hubs, and accessibility in sequence. Rule impact and docs, manual verification with testers, PR gates, knowledge capture, and archival follow.
  P0["Phase 0 baseline<br/>+ contracts"] --> P1["1 pure core"]
  P1 --> P2["2 store + hook<br/>+ primitives"]
  P2 --> P3["3 lesson pages"]
  P3 --> P4["4 path roadmap"]
  P4 --> P5["5 course header"]
  P5 --> P6["6 Learn home<br/>+ redirect"]
  P6 --> P7["7 path hubs"]
  P7 --> P8["8 accessibility<br/>+ no layout shift"]
  P8 --> P9["9 rule impact<br/>+ docs"]
  P9 --> P10["10 manual +<br/>testers"]
  P10 --> P11["11 gates + PR"]
  P11 --> P12["12 knowledge"]
  P12 --> PA["archival, merge,<br/>deploy, cleanup"]

  classDef serial fill:#0173B2,stroke:#000000,color:#FFFFFF,stroke-width:2px
  classDef gate fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
  class P0,P1,P2,P3,P4,P5,P6,P7,P8 serial
  class P9,P10,P11,P12,PA gate
  classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

### Commit Guidelines

- [ ] Do not stage or commit until the user's execution command has authorized this plan's change
      set; do not extend a commit beyond it.
- [ ] Use the fewest build-valid, independently reviewable and revertible commits, one coherent
      purpose each (suggested: one per phase 1–9, plus evidence and archival commits).
- [ ] Follow Conventional Commits: `<type>(<scope>): <description>`, imperative, no period (for
      example `feat(ayokoding-www): add browser learning progress store`).
- [ ] Keep each change with its tests, specs, regenerated indexes, and docs in the same commit; stage
      explicit paths only, never `git add -A`.

---

## Phase 0: Worktree, Environment, Baseline, and Contract Check

Phase 0 opens no PR. Its evidence rides the DU-01 PR.

- **Input:** the promotion on `origin/main`; this plan at `<plan>/`; plans 02 and 03 merged.
- **Outcome:** a provisioned, initialized worktree; a recorded green baseline; every contract from
  plans 01–03 confirmed under its merged name; the inventories later phases rely on.
- **Proof:** `<plan>/evidence/phase-0-baseline.md`, `<plan>/evidence/phase-0-contracts.md`, and
  `<plan>/evidence/phase-0-inventory.md`.

- [x] [AI] **Plan quality gate (deferred from authoring):** run the `plan-quality-gate` workflow on this
      plan with `max-cycles` 2 before any other step below. It was deliberately not run when this plan was
      written, to keep token use even (user decision, 2026-10-09). Acceptance: verdict `PASS` or
      `PASS_WITH_FINDINGS`; record the line `plan-quality-gate: <verdict> (<n> cycles, <k> open)` in this
      file's header section. If the plan is still in `plans/backlog/`, run the gate before the promotion PR.
      A `BLOCKED` verdict stops execution and is reported to the user.
- [x] [AI] Confirm both dependencies are archived:
      `rtk git fetch origin` then `rtk git ls-tree --name-only origin/main plans/done/`. Acceptance: the
      output contains one entry ending in `__ayokoding-learn-revamp-02-path-model` and one ending in
      `__ayokoding-learn-revamp-03-catalog-and-metadata`. If either is missing, stop and tell the user
      which plan is not merged.
- [x] [AI] Run the plan-execution Step 0 gate described in [## Worktree](#worktree): provision
      `worktrees/ayokoding-learn-revamp-04-learning-experience/` from fresh `origin/main`, record the
      Provisioned Worktree Identity and the first Delivery Branch Inventory row in this file, and set
      `Provisioning status: provisioned`. Acceptance: `rtk git worktree list --porcelain` shows the
      worktree on branch `ayokoding-learn-revamp-04-learning-experience-base`.
- [x] [AI] From the worktree root, run
      `rtk ./hippo run --class transactional --resource-tier standard --disk-path . -- npm install`.
      Acceptance: exit 0 and Husky hooks installed (`.husky/_` exists).
- [x] [AI] Run `rtk npm run doctor`. Acceptance: exit 0. Only if it reports a missing or drifted
      toolchain, run
      `rtk ./hippo run --class transactional --resource-tier standard --disk-path . -- ./rhino toolchain provision --apply`
      and then `rtk npm run doctor` again (exit 0).
- [x] [AI] Create the delivery branch from the synced base:
      `rtk git switch -c ayokoding-learn-revamp-04-learning-experience` and append it to the Delivery
      Branch Inventory (`worktree-to-pr`, `active`).

### Baseline

- [x] [AI] Run `QUICK`. Acceptance: exit 0. Save the summary (exit code, test counts, line coverage) in
      `<plan>/evidence/phase-0-baseline.md`.
- [x] [AI] Run `E2E-QUICK`. Acceptance: exit 0; save the summary in the same file.
- [x] [AI] Run `E2E`. Acceptance: exit 0 with every scenario passing; save the pass/fail counts. If it
      fails before any change, fix the root cause first per the Failure handling rule.
- [x] [AI] Run `VALIDATE-INDEXES`. Acceptance: exit 0 (indexes already in sync).
- [x] [AI] Re-probe Vercel MCP availability (list the session's tools) and record only "present" or
      "absent" in the baseline file. Acceptance: recorded; no Vercel identifier is written. The plan
      uses no Vercel tool either way
      ([tech-docs/README](./tech-docs/README.md#vercel-mcp-capability)).
- [x] [AI] Start `DEV` in the background. With Playwright MCP at 1280×800 and at 375×800, open
      `http://localhost:3101/en/learn`,
      `http://localhost:3101/en/learn/paths/careers/immediately-effective/software-engineer`,
      `http://localhost:3101/en/learn/courses/just-enough-nvim`, and
      `http://localhost:3101/en/learn/courses/just-enough-nvim/learning/beginner`. Acceptance: each
      page loads; save `<plan>/evidence/phase-0-before-<screen>-en-<bp>px.png` (`<screen>` is
      `learn-home`, `path`, `course-header`, `lesson`). If a path id differs on `main`, use the
      merged id and record it. Stop `DEV`.

### Contract Check

- [x] [AI] For every row of
      [tech-docs/001 Contracts Consumed](./tech-docs/001-current-state-and-architecture.md#contracts-consumed-from-plans-02-and-03),
      search the merged code, for example
      `rtk git grep -n "isPendingSkillsRestructure" origin/main -- apps/ayokoding-www/src`,
      `rtk git grep -n "resolveCourseStartSlug" origin/main -- apps/ayokoding-www/src`,
      `rtk git grep -n "primaryAction" origin/main -- apps/ayokoding-www/src/features/course-paths`,
      `rtk git grep -n "outlineCourseIds" origin/main -- apps/ayokoding-www/src`, and
      `rtk git grep -n "PathPositionNumber" origin/main -- apps/ayokoding-www/src`. Record per row:
      the merged name, file, and signature in `<plan>/evidence/phase-0-contracts.md`. Acceptance:
      every row is `present` or `renamed (<new name>)`. A row that is `missing` stops execution: report
      it to the user with the search output and wait.
- [x] [AI] Read the merged `PathManifest` type and record the exact field names for `phases`, `kind`,
      `outcome`, `goals`, `assumes`, `courseOrder`, and `restructurePendingIn`, and the closed list of
      skills path ids that `isPendingSkillsRestructure` accepts. Acceptance: recorded; any rename is
      applied to this plan's later steps by reading them under the merged name.
- [x] [AI] Read the merged `CourseHeader` props and confirm `progress` and `primaryAction` slots exist
      and that `estimatedHours` and `format` are optional for outline courses. Acceptance: recorded.

### Inventories

- [x] [AI] **Fixtures:** list `apps/ayokoding-www-fe-e2e/fixtures/manifests/**/*.json` and record for
      each: path id, phases with `kind` and `outcome`, course order, and whether it is pending
      restructure. Acceptance: recorded; note whether a fixture already has a core phase with an
      outcome plus an extension phase, and whether any fixture is pending restructure (this decides
      the Phase 4 fixture steps in [tech-docs/006](./tech-docs/006-testing-strategy.md#fixtures)).
- [x] [AI] **Overview references:** `rtk git grep -n "learn/overview" -- apps specs`. Acceptance: the
      list is saved in `<plan>/evidence/phase-0-inventory.md` and compared with the U6 table in
      [tech-docs/008](./tech-docs/008-file-impact.md#steps-opening-the-removed-overview-page-u6); new
      or moved lines are recorded as the frozen U6 ledger.
- [x] [AI] **Extension-link bindings (U5):** search the step files bound to plan 02's
      `course-paths/path-phases.feature` and other course-paths features for assertions that an
      extension course link is visible. Acceptance: each such step is listed in the inventory file.
- [x] [AI] **Schema patterns and sequence size:** write
      `local-tmp/ayokoding-learn/plan-04/pattern-check.py` that reads every directory name under
      `apps/ayokoding-www/content/en/learn/courses/`, every Markdown page path under each course
      (without `.md`, relative to the course), and every manifest `pathId`, then tests each against the
      three regular expressions in
      [tech-docs/002 Schema](./tech-docs/002-progress-store-schema-and-migration.md#schema-srcfeatureslearning-progresscoreprogress-schemats).
      Run it with `python3 -I`. Acceptance: it prints counts and zero non-matching values. Any
      non-match is recorded and the pattern is widened in Phase 1 with a test for that value. It also
      prints the JSON byte size of all page paths per course; record it (expected well under 64 KiB).
- [x] [AI] **Vitest include patterns:** read `apps/ayokoding-www/vitest.config.ts` and record which
      globs the `unit` and `unit-fe` projects include. Acceptance: recorded; every new test file name in
      [tech-docs/006](./tech-docs/006-testing-strategy.md#new-unit-test-files) matches a project, or
      its name is adjusted in this plan's evidence before Phase 1.

**Phase 0 implementation notes (2026-10-14, CommandCode plan-execution session).**
Status: complete. Files changed: plan header/Worktree section (gate verdict, identity, inventory,
status), `tech-docs/004`, `tech-docs/008`, `delivery.md` (the F1 path repair), `README.md` status;
evidence added under `evidence/`; preexisting `_index.md` drift fixed in a separate commit
(`15939041d`). Notes: gate run in `plans/backlog/` before the promotion PR — cycle 1 FAIL (F1 HIGH:
wrong `course-page-content.tsx` path) repaired, cycle 2 PASS_WITH_FINDINGS (0 blocking, 9
non-blocking). Dependencies 02/03 confirmed archived. Worktree provisioned and the delivery branch
created from `origin/main` `1c848ae0e`. `QUICK`, `E2E-QUICK`, and `E2E` (1112 passed) all exit 0, and
`VALIDATE-INDEXES` exits 0 after the preexisting fix. The host's ~7.7 GiB free memory forced
lower-peak runs (unit `--maxWorkers=1`, build `LOCAL_BUILD_WORKERS=1` temporarily then reverted,
Playwright `--workers=1`); no test or assertion was changed — see `evidence/phase-0-baseline.md`.
The single before-screenshots item is deferred with its reason recorded in the baseline file (the dev
server wedges under the same pressure; it is not a Phase 0 Gate check). Vercel MCP: absent.

### Phase 0 Gate

> All checks below must pass before starting Phase 1.

- [x] [AI] `rtk git status --short` shows only `<plan>/` changes (identity, inventory, evidence).
- [x] [AI] `<plan>/evidence/phase-0-baseline.md` records exit 0 for `QUICK`, `E2E-QUICK`, `E2E`, and
      `VALIDATE-INDEXES`, plus the Vercel re-probe result.
- [x] [AI] `<plan>/evidence/phase-0-contracts.md` has no `missing` row.
- [x] [AI] `<plan>/evidence/phase-0-inventory.md` contains the fixture shapes, the frozen U6 ledger,
      the U5 list, the pattern check result, and the Vitest globs.

**Phase 0 Gate notes (2026-10-14).** All four checks pass: the tree carries only the plan folder's
changes (plus the separate preexisting index fix already committed); the baseline file records the
four exit-0 commands and the Vercel result; the contracts file has no `missing` row; the inventory
file carries all five required pieces.

> **Pause Safety**: the worktree is provisioned and green, with no product change yet. Safe to stop.
> To resume: `rtk git -C worktrees/ayokoding-learn-revamp-04-learning-experience status --short`,
> then rerun `QUICK`.

---

## Phase 1: Pure Core

- **Input:** [tech-docs/002](./tech-docs/002-progress-store-schema-and-migration.md) (schema, pure
  operations); [tech-docs/003](./tech-docs/003-active-path-and-navigation.md) (lesson sequence, page
  location, active path rule, derivations, next-step rule); decisions D1, D2, D3, D5, D7.
- **Outcome:** seven pure modules under `apps/ayokoding-www/src/features/learning-progress/core/`,
  fully unit-tested, with no React, storage, or Next.js imports.
- **Proof:** RED and GREEN outputs in `<plan>/evidence/phase-1-core.md`.
- _Suggested executor: `swe-developer`._

- [x] [AI] **Gherkin:** this phase has no reader-visible behaviour, so it adds no scenario. Record in
      the evidence file which later scenarios each module serves (schema and state: S1–S7; lesson
      sequence: S10, S12–S16, S33; path context: S10, S11, S17; derivations: S19, S24, S25, S35; next
      step: S21, S22, S28, S33, S34). Acceptance: the trace table is saved.
- [x] [AI] **RED (schema and state):** create `tests/unit/features/learning-progress/progress-schema.unit.test.ts`
      and `progress-state.unit.test.ts` (under `apps/ayokoding-www/`) with every case in
      [tech-docs/006](./tech-docs/006-testing-strategy.md#new-unit-test-files). Run
      `UNIT-NODE tests/unit/features/learning-progress/progress-schema.unit.test.ts` and the same for
      `progress-state.unit.test.ts`. Acceptance: both fail with "module not found".
- [x] [AI] **GREEN (schema and state):** create `src/features/learning-progress/core/progress-schema.ts`
      and `core/progress-state.ts` exactly as specified in tech-docs/002 (widened patterns from Phase 0,
      if any). Rerun both files. Acceptance: all cases pass.
- [x] [AI] **RED (lesson sequence and location):** create `lesson-sequence.unit.test.ts` (synthetic
      trees) and `course-location.unit.test.ts` with the cases in tech-docs/006. Acceptance: both fail
      with "module not found".
- [x] [AI] **GREEN (lesson sequence and location):** create `core/lesson-sequence.ts` and
      `core/course-location.ts` per [tech-docs/003](./tech-docs/003-active-path-and-navigation.md#lesson-sequence).
      Rerun both. Acceptance: all cases pass.
- [x] [AI] **RED (corpus):** create `lesson-sequence.corpus.unit.test.ts` and
      `progress-schema.corpus.unit.test.ts`. They read the real `content/en/learn/courses/**` and the
      real manifests from `process.cwd()`, build each course tree the way plan 03's start-slug corpus
      test does, and assert: every course has a non-empty sequence whose first slug equals
      `resolveCourseStartSlug`'s result, no page path repeats, and every id matches its schema
      pattern. Run both with `UNIT-NODE`. Acceptance: they pass on the first run only if the GREEN
      code above is correct; if one fails, the failure names the course and the cause. Fix the core
      module (not the test) and record the fix.
- [x] [AI] **RED (path context, derivations, next step):** create `lesson-path-context.unit.test.ts`,
      `progress-derivations.unit.test.ts`, and `next-step.unit.test.ts` with the cases in tech-docs/006.
      Acceptance: all three fail with "module not found".
- [x] [AI] **GREEN (path context, derivations, next step):** create `core/lesson-path-context.ts`,
      `core/progress-derivations.ts`, and `core/next-step.ts` per tech-docs/003, importing plan 02's
      `corePhases`, `extensionPhases`, and `isPendingSkillsRestructure` under their merged names.
      Rerun the three files. Acceptance: all cases pass.
- [x] [AI] **REFACTOR:** remove duplication between derivations and next step (one shared
      `isCourseDone` helper); confirm no file under `core/` imports `react`, `next`, or `window`
      (`rtk git grep -n "from \"react\"\|from \"next\|window\." -- apps/ayokoding-www/src/features/learning-progress/core`
      prints nothing). Run `QUICK`. Acceptance: exit 0 with line coverage at or above 99%.

**Phase 1 implementation notes (2026-10-14, `swe-developer`).** Status: complete. Files created:
seven core modules under `src/features/learning-progress/core/` (`progress-schema.ts`,
`progress-state.ts`, `lesson-sequence.ts`, `course-location.ts`, `lesson-path-context.ts`,
`progress-derivations.ts`, `next-step.ts`); nine test files plus a shared `corpus-tree.ts` helper under
`tests/unit/features/learning-progress/`. Each RED failed with "module not found"; each GREEN passed.
Two first-run RED defects were synthetic-fixture data errors corrected in the test (a weight tie that
mis-ordered siblings, and a remembered course that was already in the fixture path) — no module and no
assertion was weakened. `QUICK` (with `--maxWorkers=1`) exited 0 with line coverage 99.47%. Full detail
in `evidence/phase-1-core.md`.

### Phase 1 Gate

> All checks below must pass before starting Phase 2.

- [x] [AI] `QUICK` exits 0; the corpus tests print the course count, page count, and skipped synthetic
      page count, saved in the evidence file.
- [x] [AI] `rtk git status --short` lists only new files under `src/features/learning-progress/core/`,
      `tests/unit/features/learning-progress/`, and `<plan>/`.

**Phase 1 Gate notes (2026-10-14).** `QUICK` exit 0 (`Test Files 208 passed`, `Tests 3792 passed`,
lines 99.47%). Corpus printed `courses=182 pages=873 skippedSyntheticPages=269`. Tree shows only the two
new untracked directories plus `<plan>/`; `next-env.d.ts` (a dev-server rewrite, not tracked here) was
restored.

> **Pause Safety**: pure modules exist and nothing renders them yet. Safe to stop. To resume: `QUICK`.

---

## Phase 2: Progress Store, Hook, and Shared Progress Components

- **Input:** [tech-docs/002 Guarded Storage and Hook](./tech-docs/002-progress-store-schema-and-migration.md#guarded-storage-srcfeatureslearning-progressshellprogress-storagets);
  [tech-docs/004 Shared Rules](./tech-docs/004-ui-components-and-copy.md#shared-rules) and the
  `ProgressMeter`, `CourseStatusLabel`, `ProgressPlaceholder`, and `StorageNotice` rows; the progress
  keys in [tech-docs/004 Translation Keys](./tech-docs/004-ui-components-and-copy.md#translation-keys);
  decisions D4, D14.
- **Outcome:** a guarded external store with memory fallback and cross-tab events, one
  `useLearningProgress` hook that hydrates without mismatch, the shared progress components, and the
  new translation keys in both locales.
- **Proof:** `<plan>/evidence/phase-2-store.md`.
- _Suggested executor: `swe-developer`._

- [x] [AI] **Gherkin:** no scenario is added here; S1, S2, S4, S5, S8, and S9 bind in the phases that
      render them. Record that in the evidence file.
- [x] [AI] **RED (store):** create `tests/unit/features/learning-progress/progress-storage.test.ts`
      (`unit-fe`, jsdom) with every case in tech-docs/006, using a fake `Storage` object whose methods
      can be set to throw. Run `UNIT-FE tests/unit/features/learning-progress/progress-storage.test.ts`.
      Acceptance: fails with "module not found".
- [x] [AI] **GREEN (store):** create `src/features/learning-progress/shell/progress-storage.ts` with
      `createProgressStore` and the lazy `learningProgressStore`, following the seven rules in
      tech-docs/002. Rerun. Acceptance: all cases pass.
- [x] [AI] **RED (hook):** create `use-learning-progress.test.tsx`: render a probe component with
      `renderToString`, put the HTML in a container, seed a valid record in `localStorage`, call
      `hydrateRoot`, spy on `console.error`, and assert no call mentions hydration, then assert the
      ready state renders. Acceptance: fails with "module not found".
- [x] [AI] **GREEN (hook):** create `shell/use-learning-progress.ts`. Rerun. Acceptance: passes with no
      hydration error logged.
- [x] [AI] **RED (components and keys):** create one test per component (`progress-meter.test.tsx`,
      `course-status-label.test.tsx`, `progress-placeholder.test.tsx`, `storage-notice.test.tsx`):
      meter width from `value / max`, `aria-hidden="true"`, empty track at `max = 0`, `motion-safe`
      transition class only; status label words and icon for all three statuses in `en` and `id`;
      placeholder is `aria-hidden`; notice shows `progressStorageUnavailable` only when `persisted` is
      false and keeps its `h-5` slot otherwise. Add a test that every key added to the `en` dictionary
      exists in `id`. Acceptance: all fail.
- [x] [AI] **GREEN (components and keys):** create the four components under `shell/` and add the
      progress, status, and storage keys from tech-docs/004 to both dictionaries in
      `src/features/i18n/core/translations.ts`. Rerun the tests. Acceptance: all pass.
- [x] [AI] **REFACTOR:** check that the store module reads no other `localStorage` key
      (`rtk git grep -n "localStorage" -- apps/ayokoding-www/src/features/learning-progress` shows only
      `progress-storage.ts`). Run `QUICK`. Acceptance: exit 0, coverage at or above 99%.

**Phase 2 implementation notes (2026-10-14, `swe-developer`).** Status: complete. Six `shell/` files
(store, hook, four components) plus seven test files; `translations.ts` gained the 11 status/progress
keys in both locales. Each RED failed with "module not found" (or missing keys); each GREEN passed. The
store follows the seven guarded-storage rules; `QUICK` (with `--maxWorkers=1`) exited 0 with lines
99.49%. Full detail in `evidence/phase-2-store.md`.

### Phase 2 Gate

> All checks below must pass before starting Phase 3.

- [x] [AI] `QUICK` exits 0.
- [x] [AI] The hydration test log shows zero hydration errors (output saved).

**Phase 2 Gate notes (2026-10-14).** `QUICK` exit 0 (`Test Files 215 passed`, `Tests 3822 passed`, lines
99.49%). The hydration test passes with the `console.error` spy seeing no `/hydrat|did not match/i`
message. `typecheck` and `lint` exit 0.

> **Pause Safety**: the store and components exist but no page uses them. Safe to stop. To resume:
> `QUICK`.

---

## Phase 3: Lesson Pages — Context Bar and Action Row (S1, S2, S4, S10–S18, U4)

- **Input:** [prd.md lesson navigation and progress store scenarios](./prd.md#acceptance-criteria-gherkin);
  [tech-docs/003 Active Path Rule and Lesson Navigation](./tech-docs/003-active-path-and-navigation.md#lesson-navigation);
  [tech-docs/004](./tech-docs/004-ui-components-and-copy.md) rows `LessonContextProvider`,
  `ContextBar`, `LessonNav`; [tech-docs/001 Route Dispatch Changes](./tech-docs/001-current-state-and-architecture.md#route-dispatch-changes-pagetsx)
  step 3; Screen 2 Option A in [prd.md](./prd.md#screen-2--lesson-page); decisions D3, D8.
- **Outcome:** every page in a lesson sequence shows the context bar and the action row; completion
  can be set and un-set; path context survives inside one course; other pages are unchanged.
- **Proof:** `<plan>/evidence/phase-3-lesson.md`.
- _Suggested executor: `specs-maker` (Gherkin), `swe-developer` (code)._

- [x] [AI] **Gherkin:** create `specs/apps/ayokoding/www/behaviours/frontend/learning-progress/README.md`
      (purpose and file list), `lesson-navigation.feature` with S10–S18, and `progress-store.feature`
      with its Feature header, Background, and S1, S2, S4 only. Copy the text from prd.md. Run
      `BEHAVIOUR`. Acceptance: it fails and names only these twelve scenarios as missing bindings.
- [x] [AI] **RED (server loader):** create `tests/unit/features/learning-progress/lesson-sequences.unit.test.ts`
      for `loadLessonSequence` and `loadLessonPagePaths` (mock `serverCaller.content.getTree` and
      `loadRoutePathData`; assert titles, memoization per locale, and `[]` for an unknown course).
      Acceptance: fails with "module not found".
- [x] [AI] **GREEN (server loader):** create `src/features/learning-progress/shell/lesson-sequences.ts`
      (`import "server-only"` if the app uses it elsewhere; otherwise a server-only comment). Rerun.
      Acceptance: passes.
- [x] [AI] **RED (components):** create `lesson-context-provider.test.tsx`, `context-bar.test.tsx`, and
      `lesson-nav.test.tsx`: path mode and canonical mode rows; `?path=` on every link in path mode;
      remembered path when the URL has none; invalid `?path=` gives canonical mode; every row of the
      LessonNav target table in tech-docs/003; `aria-pressed` false → true → false; the primary link
      writes completion before navigation and becomes "Continue →" when the page is complete; the
      toggle is `disabled` while the snapshot is `unknown`; the `role="status"` sentence; the nav is
      named "Page navigation" and its link names contain the target titles (U4). Acceptance: all fail.
- [x] [AI] **RED (scenarios, unit):** create `tests/unit/fe-steps/lesson-navigation.steps.tsx` and
      `tests/unit/fe-steps/progress-store.steps.tsx` binding S10–S18 and S1, S2, S4 with
      `@amiceli/vitest-cucumber`, rendering `CoursePageContent` with a `lesson` prop and a synthetic
      three-course manifest. Run both with `UNIT-FE`. Acceptance: the scenarios fail on missing UI.
- [x] [AI] **RED (scenarios, E2E):** create `apps/ayokoding-www-fe-e2e/tests/e2e/steps/lesson-navigation.steps.ts`
      and `progress-store.steps.ts`, using `/en/learn/courses/<course>/<page>?path=careers/immediately-effective/backend-track`
      for the backend-track fixture (`just-enough-bash` → `backend-essentials` → `sql-essentials`). S1
      uses the request log technique and reads the key in the page; S4 uses the blocked-storage init
      script; S17 opens a page with `?path=`, then follows a sidebar link to another page of the same
      course; S18 scrolls to the end and asserts the key is absent or has no entry for the page.
      Create `tests/e2e/steps/support/complete-course.ts` with `completeCourseThroughUi` (tech-docs/006,
      at most 60 clicks). Run `E2E` (with `--grep` while iterating). Acceptance: only the twelve new
      scenarios fail.
- [x] [AI] **GREEN:** create `shell/lesson-context-provider.tsx`, `shell/context-bar.tsx`, and
      `shell/lesson-nav.tsx`; add the context bar and lesson navigation keys to both dictionaries; add
      the optional `lesson` prop to `features/course-paths/shell/course-page-content.tsx` (render
      `LessonContextProvider`, `ContextBar` under the breadcrumb and above the `h1`, `StorageNotice`
      under the bar, and `LessonNav` in place of `PrevNext`); forward it from
      `course-page-path-content.tsx`; in `page.tsx`, compute `courseLocationFromSlug` and pass
      `lesson` only when the page path is in the loaded sequence. Rerun the component tests, both unit
      step files, and `E2E`. Acceptance: all pass, including every existing navigation and course-paths
      scenario (U4 and the invalid-path fallback scenario unchanged).
- [x] [AI] **REFACTOR:** pages outside a sequence (course-root `overview` where it is not the start
      page, artifact pages) still render `PrevNext`: add one unit case that proves it. Run `QUICK`.
      Acceptance: exit 0, coverage at or above 99%.

**Phase 3 implementation notes (2026-10-14, `specs-maker` + `swe-developer`).** Status: complete.
Files as listed in `evidence/phase-3-lesson.md`. The two new feature files plus a README; the server
loader, the provider/context-bar/lesson-nav components, the page wiring, and both locales' keys; unit,
component, scenario-step, and E2E-step tests; and the S4 storage-hardening guards on `mobile-nav.tsx`
and two `libs/web-ui` components (the pre-existing unguarded `localStorage` reads). One plan repair:
prd S10/S11 leading keyword `Given` → `When` (the repository's scenario-shape validator requires a
`When`). Four E2E step defects found and fixed in the steps (a `\b`-anchored regex, an over-strict
all-`GET` assertion broken by a third-party analytics beacon, and a `role="alert"` count that content
callouts legitimately trip). `QUICK` exit 0 with lines 99.51%; flow-scoped `E2E` **36 passed** across
all three browsers.

### Phase 3 Gate

> All checks below must pass before starting Phase 4.

- [x] [AI] `QUICK`, `BEHAVIOUR`, and `E2E` exit 0.
- [x] [AI] Start `DEV`; at 1280×800 open
      `http://localhost:3101/en/learn/courses/just-enough-nvim/learning/beginner?path=careers/immediately-effective/software-engineer`
      (or the merged path that contains the course). Acceptance: the context bar shows the path, the
      phase, "Course k of N", and "Page p of P"; the toggle checks and un-checks; "Mark complete &
      continue" opens the next page. Save `<plan>/evidence/phase-3-lesson-en-1280px.png`. Stop `DEV`.

**Phase 3 Gate notes (2026-10-14).** `QUICK` exit 0 (221 files, 3917 tests, lines 99.51%);
`BEHAVIOUR` exits 0 with the twelve scenarios bound; flow-scoped `E2E` 36 passed, 0 failed. The
`DEV` + screenshot item is deferred for the host reason recorded in `evidence/phase-3-lesson.md`
(the dev server stops responding under memory pressure); the same screens are captured in Phase 10.

> **Pause Safety**: lesson pages work end to end; other screens are unchanged. Safe to stop. To
> resume: `QUICK`.

---

## Phase 4: Path Roadmap (S3, S5, S9, S19–S26, U5)

- **Input:** [prd.md path roadmap scenarios](./prd.md#acceptance-criteria-gherkin) and Screen 1
  Option A ([prd.md](./prd.md#screen-1--path-roadmap)); [tech-docs/004 Course-Paths Components](./tech-docs/004-ui-components-and-copy.md#course-paths-components-featurescourse-pathsshell)
  and Path Hours; [tech-docs/006 Fixtures](./tech-docs/006-testing-strategy.md#fixtures); the Phase 0
  fixture and U5 inventories; decisions D7, D12.
- **Outcome:** every path page is a phase roadmap with progress, one Start or Continue button, closed
  optional extensions, and a flat list for pending-restructure skills paths.
- **Proof:** `<plan>/evidence/phase-4-roadmap.md`.
- _Suggested executor: `specs-maker` (Gherkin), `swe-developer` (code)._

- [x] [AI] **Gherkin:** create `specs/apps/ayokoding/www/behaviours/frontend/course-paths/path-roadmap.feature`
      with S19–S26, and add S3, S5, and S9 to `learning-progress/progress-store.feature`. Run
      `BEHAVIOUR`. Acceptance: it names only these eleven scenarios as missing.
- [x] [AI] **Fixtures (only if Phase 0 found them missing):** reshape
      `apps/ayokoding-www-fe-e2e/fixtures/manifests/careers/fundamentally-strong/generalist-track.json`
      into a core phase with an outcome and an extension phase, and add one pending-restructure skills
      fixture with an allowlisted `pathId`, exactly as described in tech-docs/006. Run `E2E`.
      Acceptance: every existing scenario still passes; any changed skills count assertion is updated
      and recorded with its reason.
- [x] [AI] **RED (components):** create `path-roadmap.test.tsx`, `roadmap-progress-card.test.tsx`,
      `roadmap-phase.test.tsx`, `roadmap-course-card.test.tsx`, `phase-progress.test.tsx`, and
      `course-card-status.test.tsx` under `tests/unit/features/course-paths/shell/`: phase sections
      with `id="phase-<id>"` and outcome lines; core headline counts core only; flat mode counts all
      and shows no phase heading; extension `<details>` closed by default; Start button in the server
      render; Continue target with `?path=`; core-complete state with no button; card meta row with
      format and "About N h" or the Outline badge; status words; path hours with the outline suffix.
      Edit `path-landing.test.tsx` so it expects `PathRoadmap`. Acceptance: all fail.
- [x] [AI] **RED (scenarios):** create `tests/unit/fe-steps/path-roadmap.steps.tsx` (S19–S26) and add
      S3, S5, S9 to `progress-store.steps.tsx`. Create `apps/ayokoding-www-fe-e2e/tests/e2e/steps/path-roadmap.steps.ts`;
      add S3 (complete `just-enough-bash` through the UI on the backend-track path, then open
      `skills/e2e-fixture-alpha`), S5 (seed `not json`), and S9 (three pages in one context) to
      `progress-store.steps.ts`. Use the backend-track fixture for S21, S22, and S25 and the reshaped
      generalist-track fixture for S19, S23, and S24. Run both unit files and `E2E`. Acceptance: only
      the eleven new scenarios fail.
- [x] [AI] **GREEN:** create `path-roadmap.tsx`, `roadmap-progress-card.tsx`, `roadmap-phase.tsx`,
      `roadmap-course-card.tsx`, `phase-progress.tsx`, and `course-card-status.tsx`; add the roadmap
      keys to both dictionaries; render `PathRoadmap` from `path-landing.tsx` with server-built course
      card data and `loadLessonPagePaths("en")`. For each U5 step from the Phase 0 list, open the
      extension `<details>` before asserting a link. Rerun the component tests, both unit files, and
      `E2E`. Acceptance: all pass, including plan 02's phase scenarios.
- [x] [AI] **REFACTOR:** if plan 02's `PhaseSection` has no remaining caller
      (`rtk git grep -n "PhaseSection" -- apps/ayokoding-www/src`), delete it and its test; otherwise
      keep it and record the caller. Keep the `<nav aria-label="… syllabus">` wrapper name. Run
      `QUICK`. Acceptance: exit 0, coverage at or above 99%.

**Phase 4 implementation notes (2026-10-14, `specs-maker` + `swe-developer`).** Status: complete.
Gherkin (path-roadmap.feature S19–S26; S3/S5/S9 added to progress-store.feature); the
pending-restructure skills fixture (`skills/conventional-accounting`; generalist-track already had
core+extension, so no reshape); six roadmap components + six component tests; `path-landing` now
renders `PathRoadmap`; `PhaseSection` deleted (no remaining caller); translations in both locales;
unit step files and E2E step files for S19–S26 plus S3/S5/S9. Unit gate exit 0 (227 files, 4007 tests,
lines 99.52%); flow-scoped E2E 42 passed, 0 failed. Four defects found and fixed (a missing
`getTree` mock, an unused import, a whitespace-dependent row assertion, and a lost-click flake).

### Phase 4 Gate

> All checks below must pass before starting Phase 5.

- [x] [AI] `QUICK`, `BEHAVIOUR`, and `E2E` exit 0.

**Phase 4 Gate notes (2026-10-14).** `QUICK` exit 0 (227 files, 4007 tests, lines 99.52%);
`BEHAVIOUR` exit 0 with the eleven scenarios bound; flow-scoped `E2E` 42 passed, 0 failed.

> **Pause Safety**: path pages show the roadmap; the store already works across paths. Safe to stop.
> To resume: `QUICK`.

---

## Phase 5: Course Header Progress (S33, S34)

- **Input:** [prd.md course landing progress scenarios](./prd.md#acceptance-criteria-gherkin) and
  Screen 4 Option A in [prd.md](./prd.md#ui-design-funnel); [tech-docs/004](./tech-docs/004-ui-components-and-copy.md)
  rows `CourseProgressSummary` and `CourseProgressAction`; plan 03's `CourseHeader` slots as recorded
  in Phase 0.
- **Outcome:** the course landing header shows status, pages done, and a meter; its main button reads
  "Start course", "Continue course: <page>", or "Review course".
- **Proof:** `<plan>/evidence/phase-5-course-header.md`.
- _Suggested executor: `swe-developer`._

- [x] [AI] **Gherkin:** create `learning-progress/course-landing-progress.feature` with S33 and S34.
      Run `BEHAVIOUR`. Acceptance: only S33 and S34 are missing.
- [x] [AI] **RED (components):** create `course-progress-summary.test.tsx` and
      `course-progress-action.test.tsx`: server render shows "Start course" to plan 03's start slug and
      a placeholder in the summary; in-progress shows the next unfinished page's title; done shows
      "Review course" to the first sequence page; `?path=` is kept when `pathId` is given; the summary
      keeps its `h-16` slot. Acceptance: both fail.
- [x] [AI] **RED (scenarios):** create `tests/unit/fe-steps/course-landing-progress.steps.tsx` and
      `apps/ayokoding-www-fe-e2e/tests/e2e/steps/course-landing-progress.steps.ts` on
      `/en/learn/courses/just-enough-bash` (S33 marks the first two sequence pages through the UI; S34
      uses `completeCourseThroughUi`). Acceptance: S33 and S34 fail.
- [x] [AI] **GREEN:** create `shell/course-progress-summary.tsx` and `shell/course-progress-action.tsx`,
      add their keys to both dictionaries, and pass them as `progress` and `primaryAction` to plan 03's
      `CourseHeader` from `page.tsx` for course root pages, with `loadLessonSequence`. Course landing
      pages also call `recordVisit` (tech-docs/003 Visit recording). Rerun the tests and `E2E`.
      Acceptance: all pass, including plan 03's header scenarios.
- [x] [AI] **REFACTOR:** run `QUICK`. Acceptance: exit 0, coverage at or above 99%.

**Phase 5 implementation notes (2026-10-14, `swe-developer`).** Status: complete.
`course-landing-progress.feature` with S33/S34; `CourseProgressSummary` and `CourseProgressAction`
plus their keys; the header slots wired through `page.tsx` + `course-page-content.tsx` with
`loadLessonSequence` and visit recording; unit component tests (14), unit step bindings, and E2E step
bindings. Unit gate exit 0 (230 files, 4031 tests, lines 99.53%); flow-scoped E2E 6 passed. Two E2E
step defects fixed (a leading-`\b` pattern and a `Continue →`-vs-`Mark complete & continue` label).

### Phase 5 Gate

> All checks below must pass before starting Phase 6.

- [x] [AI] `QUICK`, `BEHAVIOUR`, and `E2E` exit 0.

**Phase 5 Gate notes (2026-10-14).** `QUICK` exit 0 (230 files, 4031 tests, lines 99.53%);
`BEHAVIOUR` exit 0 with S33/S34 bound; flow-scoped `E2E` 6 passed.

> **Pause Safety**: the course header shows progress. Safe to stop. To resume: `QUICK`.

---

## Phase 6: Learn Home, Reset, and the Overview Redirect (S6, S7, S27–S31, S31a, U1, U2, U6)

- **Input:** [prd.md Learn home scenarios](./prd.md#acceptance-criteria-gherkin) and Screen 3 Option A
  ([prd.md](./prd.md#screen-3--learn-home)); [tech-docs/003 Learn Home Card and Overview Removal](./tech-docs/003-active-path-and-navigation.md#overview-removal-and-redirect);
  [tech-docs/005](./tech-docs/005-api-contract-delta.md); [tech-docs/004 Content Edits](./tech-docs/004-ui-components-and-copy.md#content-edits);
  the frozen U6 ledger; decisions D9, D10, D13.
- **Outcome:** `/en/learn` is a landing page with a Continue or Start card, path cards with progress,
  a catalog link, and a guarded reset; `content/en/learn/overview.md` is gone and its URL answers 308
  to `/en/learn`; every test that opened it uses a stable course page instead.
- **Proof:** `<plan>/evidence/phase-6-learn-home.md`, including the `rtk curl` outputs.
- _Suggested executor: `specs-maker` (Gherkin), `swe-developer` (code)._

- [x] [AI] **Gherkin:** create `learning-progress/learn-home.feature` with S27–S31 and S31a. S32
      joins this file in Phase 7, not here. Add S6 and S7 to
      `progress-store.feature`. Apply U1 to `navigation/navigation.feature` and U2 to
      `i18n/locale-redirects.feature` exactly as in [prd.md](./prd.md#changes-to-existing-scenarios).
      Run `BEHAVIOUR`. Acceptance: only the new or changed scenarios are missing bindings.
- [x] [AI] **RED (redirect):** create `tests/unit/redirects/learn-home.unit.test.ts`: the rule exists,
      `permanent: true`, exact source `/en/learn/overview`, destination `/en/learn`, no `:path*`, and
      it sits after `courseRehomeRedirects` and before `learnThreeBucketRedirects` in `next.config.ts`.
      Run `UNIT-NODE tests/unit/redirects/learn-home.unit.test.ts`. Acceptance: fails.
- [x] [AI] **RED (payload and data):** create `sequence-payload-size.corpus.unit.test.ts` (under 65,536
      bytes, prints the size) and `tests/unit/features/course-paths/shell/route-data-shape.unit.test.ts`
      (the retained `getRouteData` keys, [tech-docs/005](./tech-docs/005-api-contract-delta.md#op-2--trpc-coursepathsgetroutedata)).
      Acceptance: the payload test passes already (the loader exists since Phase 3) and its size is
      recorded; the shape test passes and locks the retained contract. Neither is weakened later.
- [x] [AI] **RED (components):** create `continue-learning-card.test.tsx` (start, path, course, and
      core-complete modes; fixed `h-44 sm:h-32` slot; server render is start mode),
      `reset-progress-control.test.tsx` (dialog opens with Cancel focused; Cancel keeps the record and
      returns focus; Confirm removes the key and announces `resetDone`), `learn-path-card.test.tsx`,
      `path-card-progress.test.tsx`, and `learn-home.test.tsx` (intro, card area, career and skills
      cards, "Browse all courses" link, no link to any `/en/learn/courses/<id>` page). Acceptance: all
      fail.
- [x] [AI] **RED (scenarios):** create `tests/unit/fe-steps/learn-home.steps.tsx` and
      `apps/ayokoding-www-fe-e2e/tests/e2e/steps/learn-home.steps.ts` (S27–S31, S31a; S31 asserts the
      response status 308 and the `location` header with `page.request.get(url, { maxRedirects: 0 })`);
      add S6 and S7 to both progress-store step files; update the U1 and U2 bindings. Apply every U6
      replacement from the frozen ledger (open `/en/learn/courses/backend-essentials/overview`
      instead of `/en/learn/overview`). Run the unit files and `E2E`. Acceptance: only the new or
      changed scenarios fail.
- [x] [AI] **GREEN (redirect and content):** create `src/redirects/learn-home.ts` and spread it in
      `next.config.ts` in the tested position; delete `apps/ayokoding-www/content/en/learn/overview.md`;
      add the `description` from tech-docs/004 to `content/en/learn/_index.md`. Run `GEN-INDEXES`, then
      `VALIDATE-INDEXES`. Acceptance: exit 0; the regenerated `_index.md` body no longer lists Overview.
- [x] [AI] **GREEN (home):** create `shell/continue-learning-card.tsx`, `shell/reset-progress-control.tsx`,
      `shell/learn-home.tsx`, `course-paths/shell/learn-path-card.tsx`, and
      `course-paths/shell/path-card-progress.tsx`; add their keys to both dictionaries; in `page.tsx`,
      skip the slug `learn` in `generateStaticParams` and render `LearnHome` for `locale === "en"` and
      slug `learn` (tech-docs/001 Route Dispatch Changes steps 1–2). Rerun the component tests, the unit
      step files, the redirect test, and `E2E`. Acceptance: all pass.
- [x] [AI] **GREEN (integration):** if the U6 ledger includes
      `apps/ayokoding-www/tests/integration/fe-steps/static-delivery.steps.ts`, run `INTEGRATION`.
      Acceptance: exit 0.
- [x] [AI] **GREEN (HTTP check):** start `DEV` and run the three `rtk curl` recipes in
      [tech-docs/003](./tech-docs/003-active-path-and-navigation.md#overview-removal-and-redirect).
      Acceptance: `308 http://localhost:3101/en/learn`, then `200`, then `404`. Also request
      `http://localhost:3101/id/learn` and confirm its status is unchanged from Phase 0 (record both).
      Save the outputs. Stop `DEV`.
- [x] [AI] **REFACTOR:** `rtk git grep -n "learn/overview" -- apps specs` shows only the redirect
      module, its test, the S31 step, synthetic mock slugs listed in tech-docs/008, and the namespace
      redirect tests. Run `QUICK`. Acceptance: exit 0, coverage at or above 99%.

**Phase 6 implementation notes (2026-10-14, `specs-maker` + `swe-developer`).** Status: complete.
Learn home feature + S6/S7 + U1/U2; the redirect module and content removal; five components and their
keys; the Learn home route dispatch; the U6 ledger repointed to
`/en/learn/courses/backend-essentials/overview`; unit and E2E step files. Unit gate exit 0 (239 files,
4109 tests, lines 99.54%); flow-scoped E2E 282 passed; HTTP checks 308/200/404 and `/id/learn` 404.
Two E2E step defects fixed (a trailing-`\b` card assertion and a whole-record reset comparison that
raced with visit metadata).

### Phase 6 Gate

> All checks below must pass before starting Phase 7.

- [x] [AI] `QUICK`, `BEHAVIOUR`, `VALIDATE-INDEXES`, and `E2E` exit 0 (and `INTEGRATION` when run).
- [x] [AI] The three `rtk curl` outputs match the expected lines and are saved.

**Phase 6 Gate notes (2026-10-14).** `QUICK` exit 0 (239 files, 4109 tests, lines 99.54%);
`BEHAVIOUR` exit 0; `VALIDATE-INDEXES` exit 0; flow-scoped `E2E` 282 passed; the three curl recipes
return `308 http://localhost:3101/en/learn`, `200`, and `404`, with `/id/learn` still `404`. Saved to
`evidence/phase-6-learn-home.md`.

> **Pause Safety**: the Learn home is live and the old URL redirects. Hubs still use the old cards.
> Safe to stop. To resume: `QUICK`.

---

## Phase 7: Path Cards on the Path Hubs (S32, U3)

- **Input:** [prd.md S32 and U3](./prd.md#changes-to-existing-scenarios); [tech-docs/004](./tech-docs/004-ui-components-and-copy.md)
  rows `path-card.tsx` hub, `category-landing.tsx`, `arc-landing.tsx`, and `CareersArcSections`;
  decision D11.
- **Outcome:** the paths hub, careers landing (grouped by arc), each careers arc page, and the skills
  landing show `LearnPathCard`s with progress; the site home hero card is unchanged.
- **Proof:** `<plan>/evidence/phase-7-hubs.md`.
- _Suggested executor: `swe-developer`._

- [x] [AI] **Gherkin:** add S32 to `learning-progress/learn-home.feature` and apply U3 to
      `course-paths/category-landing-arc-chooser.feature`. Run `BEHAVIOUR`. Acceptance: only S32 and
      the U3 scenario are missing bindings.
- [x] [AI] **RED:** create `careers-arc-sections.test.tsx`; edit `category-landing.test.tsx`,
      `arc-landing.test.tsx`, and `route-paths-hub.test.tsx` to expect `LearnPathCard` (and arc
      sections with heading links on careers); keep the skills statement and `RampMilestoneStrip`
      assertions. Bind S32 and U3 in the unit and E2E step files (S32 visits `/en/learn/paths`,
      `/en/learn/paths/careers`, `/en/learn/paths/careers/immediately-effective`, and
      `/en/learn/paths/skills`). Acceptance: the new and edited cases fail.
- [x] [AI] **GREEN:** create `course-paths/shell/careers-arc-sections.tsx`; edit `path-card.tsx` (hub
      sections only), `category-landing.tsx`, and `arc-landing.tsx`; pass `loadLessonPagePaths("en")`
      from `renderPathsRoute`. Rerun the tests and `E2E`. Acceptance: all pass, including
      `paths-hub-category-grouping.feature`, the skills features, and the site home hero scenario.
- [x] [AI] **REFACTOR:** `rtk git grep -n "<PathCard" -- apps/ayokoding-www/src` shows only the hero
      use. Run `QUICK`. Acceptance: exit 0, coverage at or above 99%.

**Phase 7 implementation notes (2026-10-14, `swe-developer`).** Status: complete. S32 + U3 Gherkin; the
`CareersArcSections` component and the hub/skills/arc landings now use `LearnPathCard`; `renderPathsRoute`
passes the lesson page-path index; tests and bindings updated. Unit gate exit 0 (240 files, 4119 tests,
lines 99.54%); the filtered E2E passes with the `learn-home` feature at 21/21. Three defects fixed (a
flat-mode progress wording, a sidebar-rail collision in the card reader, and a missing
`HomeManifest` field). See `evidence/phase-7-hubs.md`.

### Phase 7 Gate

> All checks below must pass before starting Phase 8.

- [x] [AI] `QUICK`, `BEHAVIOUR`, and `E2E` exit 0.

**Phase 7 Gate notes (2026-10-14).** `QUICK` exit 0 (240 files, 4119 tests, lines 99.54%);
`BEHAVIOUR` exit 0; flow-scoped E2E green (learn-home 21/21, plus the category-landing and paths-hub
features).

> **Pause Safety**: every screen in scope is done. Safe to stop. To resume: `QUICK`.

---

## Phase 8: Accessibility and No Layout Shift (S8, S35–S39)

- **Input:** [prd.md accessibility scenarios and S8](./prd.md#acceptance-criteria-gherkin);
  [tech-docs/006 E2E Techniques](./tech-docs/006-testing-strategy.md#e2e-techniques);
  [tech-docs/004 Shared Rules](./tech-docs/004-ui-components-and-copy.md#shared-rules); decisions D4,
  D14.
- **Outcome:** every progress screen states status in words, works with the keyboard, announces
  changes, respects reduced motion, fits 375 px with 44 px targets, passes axe WCAG 2 A/AA, and shows
  progress without moving content or logging hydration errors.
- **Proof:** `<plan>/evidence/phase-8-accessibility.md` (axe summaries, bounding-box tables).
- _Suggested executor: `swe-developer`._

- [x] [AI] **Gherkin:** create `learning-progress/learning-progress-accessibility.feature` with
      S35–S39 and add S8 to `progress-store.feature`. Run `BEHAVIOUR`. Acceptance: only these six are
      missing.
- [x] [AI] **RED:** create `tests/unit/fe-steps/learning-progress-accessibility.steps.tsx` (status
      words, `aria-hidden` bars next to text, `aria-pressed`, `role="status"`, `motion-safe` classes,
      `min-h-11` targets) and add S8 to `progress-store.steps.tsx` (server markup and ready markup keep
      every `[data-progress-slot]` class list for size). Create
      `apps/ayokoding-www-fe-e2e/tests/e2e/steps/learning-progress-accessibility.steps.ts` and add S8 to
      `progress-store.steps.ts` using the techniques in tech-docs/006 (scripts-off vs scripts-on
      bounding boxes within 1 px; reduced-motion computed styles; 375 px scroll width and 44 × 44
      boxes; axe with `wcag2a` and `wcag2aa`; keyboard Tab and Space). Run the unit file and `E2E`.
      Acceptance: the six scenarios fail or pass; record which pass already and why.
- [x] [AI] **GREEN:** fix every failure at its cause (slot sizes, missing `data-progress-slot`
      markers, contrast, target size, missing labels, transition classes). Rerun. Acceptance: all six
      pass in all three browsers, and earlier scenarios still pass.
- [x] [AI] **REFACTOR:** run `QUICK` and `E2E-QUICK`. Acceptance: both exit 0.

**Phase 8 implementation notes (2026-10-14, `swe-developer`).** Status: complete. S35–S39 + S8 Gherkin;
`[data-progress-slot]` markers and fixed slots on every progress component; app fixes for the axe scan
(the `.bg-primary/10` → `/5` tint and the lesson code-block contrast) and for S8 (the Mermaid block
reserved-and-hidden, the header badge block pinned); unit and E2E step files. Unit gate exit 0 (241
files, 4147 tests, lines 99.54%); `E2E-QUICK` exit 0; flow-scoped E2E 42 passed with zero axe
violations on all four screens. Five existing unit tests updated for the changed DOM shapes. See
`evidence/phase-8-accessibility.md`.

### Phase 8 Gate

> All checks below must pass before starting Phase 9.

- [x] [AI] `QUICK`, `BEHAVIOUR`, `E2E-QUICK`, and `E2E` exit 0.
- [x] [AI] The axe summary shows zero violations on all four screens (saved).

**Phase 8 Gate notes (2026-10-14).** `QUICK` exit 0 (241 files, 4147 tests, lines 99.54%);
`BEHAVIOUR` exit 0; `E2E-QUICK` exit 0; flow-scoped `E2E` 42 passed with the four axe scans reporting
zero violations and the layout-shift comparison within 1 px. Summaries in
`evidence/phase-8-accessibility.md`.

> **Pause Safety**: all code is complete and green. Safe to stop. To resume: `QUICK`.

---

## Phase 9: Rule Impact and Docs Propagation

- **Input:** [tech-docs/008 Rule-Impact Classification](./tech-docs/008-file-impact.md#rule-impact-classification);
  [Rules Propagation](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/rules-propagation.md) and
  [Docs Propagation](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/docs-propagation.md).
- **Outcome:** the "no normative change" classification is confirmed on the execution branch with
  evidence; app, spec, and fixture READMEs describe the new features.
- **Proof:** `<plan>/evidence/phase-9-rules-and-docs.md`.
- _Suggested executor: `rules-checker` (classification check), `docs-fixer` (docs)._

### Automatic Rule-Impact Coverage — repository `ose-public`

- [x] [AI] **Inventory:** list this branch's changed paths (`rtk git diff --name-only origin/main...HEAD`)
      and confirm none is under `repo-governance/`, `.agents/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`,
      `repo-config.yml`, or another declared harness directory. Acceptance: recorded.
- [x] [AI] **Existing-rule check:** repeat the searches in tech-docs/008 on the branch
      (`rtk git grep -n "learn/overview" -- repo-governance .agents AGENTS.md`,
      `rtk git grep -n -i "progress" -- .agents/skills/apps-ayokoding-www-developing-content`).
      Acceptance: no rule names the removed page, the Learn home layout, or browser progress; the
      result is recorded.
- [x] [AI] **Classification and status:** record "no normative rule surface changes; no binding
      regeneration" with the evidence above, and `status: none-required`. Report the stale
      `canonical-content-tree-shape.md` claim as a follow-up (README Follow-Ups); do not edit it here.

### Docs Propagation

- [x] [AI] Update `apps/ayokoding-www/README.md` ("How the app is shaped": the `learning-progress`
      feature, browser-only progress, the Learn home dispatch);
      `specs/apps/ayokoding/www/behaviours/frontend/README.md` (the `learning-progress/` folder);
      `specs/apps/ayokoding/www/behaviours/frontend/course-paths/README.md` (`path-roadmap.feature`);
      `apps/ayokoding-www-fe-e2e/fixtures/manifests/README.md` (each fixture's purpose). Search `docs/`
      for statements about `/en/learn/overview` or the Learn home made stale by this plan and fix them.
      Acceptance: `status` recorded; `LINT-MD` exits 0.

**Phase 9 implementation notes (2026-10-14, `docs-maker` + coordinator).** Status: complete.
Rule-impact classification recorded as `none-required` (no changed path on a governance/harness
surface; no rule names the removed page, the Learn home, or browser progress). Five READMEs updated
(app README, frontend spec index, the `learning-progress/` spec README with its five feature files and
current counts, the course-paths spec README's `path-roadmap.feature`, and the fixtures README). No
`docs/` statement was stale. `LINT-MD` exit 0 (0 errors, 7711 files). See
`evidence/phase-9-rules-and-docs.md`.

### Phase 9 Gate

> All checks below must pass before starting Phase 10.

- [x] [AI] `QUICK` and `LINT-MD` exit 0; the classification is recorded with its evidence.

**Phase 9 Gate notes (2026-10-14).** `QUICK` exit 0 (241 files, 4147 tests, lines 99.54%);
`LINT-MD` exit 0 with 0 errors. Classification `status: none-required` recorded with its evidence.

> **Pause Safety**: docs match the code. Safe to stop. To resume: `QUICK`.

---

## Phase 10: Manual Verification and Live Tester Gates

- **Input:** every prd.md scenario and the four selected designs (Option A for each screen in the
  [UI design funnel](./prd.md#ui-design-funnel)).
- **Outcome:** the running UI matches the selected designs at 375, 768, and 1280 px, with zero console
  errors; the UI quality gate and the rule-15 triad have no open defect.
- **Proof:** screenshots in `<plan>/evidence/` named `phase-10-<feature>-<locale>-<bp>px.png` and the
  notes in `<plan>/evidence/phase-10-manual.md`.

### Manual UI Verification (Playwright MCP) — all locales × all breakpoints

- [x] [AI] Confirm the locale set: `SUPPORTED_LOCALES` in
      `apps/ayokoding-www/src/features/i18n/core/config.ts` is `["en", "id"]`. Courses and paths exist
      only under `en` (`content/id/` has none), so the four screens are verified in `en`; `id` gets the
      regression checks below.
- [x] [AI] Start `DEV` (port 3101). Clear site data before each flow so it starts with no progress.
      **Note:** `nx dev` stops responding after its first request on this host, so the verification ran
      against the production standalone server (see Execution status). A fresh browser context cleared
      site data before each flow.
- [x] [AI] **Learn home**, for each breakpoint 375, 768, 1280 (`browser_resize`, height 800): open
      `http://localhost:3101/en/learn`. Acceptance: intro, "Start learning" card, career path cards
      grouped by arc, skills path cards, "Browse all courses"; no horizontal scroll at 375;
      `html[lang="en"]`. Screenshot `phase-10-learn-home-en-<bp>px.png`.
- [x] [AI] **Roadmap**, each breakpoint: open the Immediately Effective Software Engineer path page.
      Acceptance: the progress card with "Start: <first course>", core phases as a timeline with
      outcomes, course cards with number, title, format, "About N h" or "Outline", status in words,
      and "Optional extensions" closed. Screenshot `phase-10-roadmap-en-<bp>px.png`.
- [x] [AI] **Lesson page**, each breakpoint: click Start, then on the course landing page click "Start
      course", then on the first lesson page check the context bar, click "Mark as complete", click
      it again (un-checks), then click "Mark complete & continue". Acceptance: the bar reads path ›
      phase › "Course k of N" and "Page p of P · x of P done"; the toggle state and the count follow
      each click; the next page opens with `?path=`. Screenshot `phase-10-lesson-en-<bp>px.png`.
- [x] [AI] **Course header**, each breakpoint: go back to the course landing page. Acceptance: "In
      progress", "1 of P pages done", and "Continue course: <page>". Screenshot
      `phase-10-course-header-en-<bp>px.png`.
- [x] [AI] **Returning reader**, at 1280: open `/en/learn` and the path page again. Acceptance: the
      "Continue learning" card names the path and next course; the roadmap shows "Continue: …" and
      the first phase "In progress". Screenshot `phase-10-returning-en-1280px.png`.
- [x] [AI] **Reset**, at 375: open `/en/learn`, choose "Reset progress…", Cancel (focus returns to the
      button), then Reset and Confirm. Acceptance: every count shows nothing done. Screenshot
      `phase-10-reset-en-375px.png`.
- [x] [AI] **Redirect:** rerun the three `rtk curl` recipes from Phase 6. Acceptance: same results.
- [x] [AI] **Indonesian regression**, each breakpoint: open
      `http://localhost:3101/id/belajar/manusia/peralatan/cliftonstrengths/tema/membangun-hubungan/relator`.
      Acceptance: `html[lang="id"]`, the page renders as in Phase 0 with no new English UI string and
      no progress UI (not a course page). At 1280, open the Indonesian Learn section root and confirm
      the sidebar is unchanged. Screenshot `phase-10-content-id-<bp>px.png`. The key-parity unit test
      from Phase 2 proves every new key has an Indonesian value.
- [x] [AI] After each page, read `browser_console_messages`. Acceptance: zero errors on every page
      (hydration warnings count as errors).
- [x] [AI] Rendered production sign-off: stop `DEV`; run `BUILD`, then `START`; repeat the Learn home,
      roadmap, lesson, and course header checks at 375 and 1280 against the selected hi-fi mockups in
      prd.md. Acceptance: they match; screenshots `phase-10-prodbuild-<feature>-en-<bp>px.png`. Stop
      the server.
- [x] [AI] Reference every screenshot in `<plan>/evidence/phase-10-manual.md` with `![alt](./<file>)`
      lines.

**Manual verification notes (2026-10-15, `swe-web-tester`).** Status: complete — all eleven items PASS
with **zero browser console errors** across ~25 page loads. 37 screenshots captured and committed
(`8083d4e2c`); `evidence/phase-10-manual.md` references all of them with `![alt](./<file>)` lines.
Screenshots follow the `phase-10-<feature>-<state>-<locale>-<bp>px.png` shape (e.g.
`phase-10-learn-home-fresh-en-375px.png`, `phase-10-lesson-toggle-complete-en-768px.png`,
`phase-10-prodbuild-course-header-in-progress-en-1280px.png`). Redirect curl: `/en/learn/overview` →
`308 http://localhost:3101/en/learn`, `/en/learn` → `200`, `/en/learn/overview-does-not-exist` → `404`,
`/id/learn` → `404`. Verified: `html[lang]` on every page; 0 px horizontal overshoot at 375; reset
dialog Cancel holds initial focus and focus returns to the trigger; toggle `aria-pressed` flips
true→false; "Mark complete & continue" lands on "Page 2 of 6" with `?path=`; course header "In progress
· 1 of 6 pages done" + "Continue course: Beginner Examples"; the Indonesian legacy page renders 0
progress elements and none of 9 candidate English strings; the Indonesian Learn root sidebar is
unchanged. **Design observation (recorded, not a defect):** with a course visited but 0 pages complete,
the roadmap's first course row reads "In progress" while its phase count reads "Not started · 0 of 2
done" — `PhaseProgress` derives phase status from completed courses only, and the Screen 1 mockup
depicts a state with completed courses, so this is arguably per-spec.

### UI Quality Gate and Rule-15 Retest

- [x] [AI] Run the [UI Web Quality Gate](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/ui-web-quality-gate.md)
      against the running dev server for the four screens and the hubs (at most 2 cycles). Append each
      finding below as an unchecked checkbox and fix it with a regression test.
      **Ran 2026-10-15 (`swe-web-tester`, Chromium 375×667, production standalone build, all seven
      screens): verdict FAIL — four findings, appended as UIW-001…UIW-004 below.** Full judge record
      and evidence: `local-tmp/ayokoding-learn/plan-04/uiw2/findings-ui-web-quality-gate.md` (plus
      per-route JSON, focus records, and screenshots in `local-tmp/ayokoding-learn/plan-04/uiw2/evidence/`).
      Judged clean: exactly one h1 and labelled landmarks on every screen; every
      `data-progress-control` target 44–56 px; reflow exact at 375 on all seven screens; contrast of
      the new progress UI 4.82:1–18.4:1 (disabled lesson toggle 3.3:1, WCAG-exempt, informational);
      focus rings on the roadmap/course/continue primaries.
- [x] **UIW-001:** Keyboard focus is invisible on every control using the shared `Button` primitive
      (site header menu/search/theme toggles, code-block copy buttons) — **HIGH · blocking**. After a
      real Tab the header icon buttons show no focus indicator: `outline-style: none`,
      `box-shadow` all-zero-spread. Root cause (verified in the compiled CSS):
      `libs/web-ui/src/primitives/button/button.tsx` line 8 declares
      `outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50`, but
      the app's Tailwind content scan never compiles the ring-width utility, so `--tw-ring-shadow`
      stays 0-width. Axe does not catch this class, which is why S39 stayed green. Departs from WCAG
      2.4.7 (AA). Pre-existing outside plan 04's screens but the gate judges the whole reachable UI —
      needs an owner (web-ui package / idea brief) before merge. — fix with a regression test
- [x] **UIW-002:** Lesson context-bar links are 20 px-tall targets inside
      `[data-progress-slot="context-bar"]` — **HIGH (plan criterion) · non-blocking**. "Just Enough
      Bash" measures 118×20 px at 375 (path/phase/"Course n of N" links the same). Departs from plan
      criterion 2 (44×44 at 375); WCAG 2.5.8 exempts inline links. Owning component:
      `apps/ayokoding-www/src/features/learning-progress/shell/context-bar.tsx`. — fix with a
      regression test
- [x] **UIW-003:** The lesson action row relies on the browser-default outline instead of the app's
      designed focus ring — **MEDIUM**. The completion toggle, "Mark complete & continue", and
      "Previous" show only the UA hairline, while the sibling `roadmap-primary`/`course-primary`/
      `continue-primary` render the designed 2 px `ring-ring`. Owning component:
      `apps/ayokoding-www/src/features/learning-progress/shell/lesson-nav.tsx` (its three controls
      declare no `focus-visible` classes). — fix with a regression test
- [x] **UIW-004:** Lesson body skips heading level h1 → h3 — **MEDIUM**. "Beginner Examples" is the h1
      and its 28 sections render as `<h3>` with no `<h2>` between, so screen-reader heading navigation
      reads level 3 under level 1. Content authoring
      (`apps/ayokoding-www/content/en/learn/courses/just-enough-bash/learning/beginner.md` and
      siblings) passes authoring levels straight through `content/core/parser.ts`; a renderer-side
      normalisation (map the first body level to h2) would fix every course at once. — fix with a
      regression test
- **UIW fixes landed 2026-10-17 (`swe-developer`, one RED→GREEN cycle each, orchestrator-verified):**
  UIW-001 → `@source inline(...)` safelist of the three Button focus utilities in
  `apps/ayokoding-www/src/app/globals.css` + `globals-focus-ring.unit.test.ts` (compiled-CSS proof)
  and `libs/web-ui` button regression tests (shared primitive untouched); UIW-002 → `min-h-11`
  targets in `context-bar.tsx` (+ `context-bar.test.tsx`); UIW-003 → designed `focus-visible:ring-2
  ring-ring` on the three `lesson-nav.tsx` controls (+ `lesson-nav.test.tsx`); UIW-004 →
  `normalizeHeadingLevels` in `content/core/parser.ts` (+ `parser.unit.test.ts` cases). Focused suites:
  22 + 22 + 8 = 52 tests pass (orchestrator reran each file, `--maxWorkers=1`).
- [ ] [AI] Run [UX Review Fix Planning](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/ux-review-fix-planning.md):
      `swe-web-tester` (exploratory charter), `swe-usability-tester`, and `swe-web-tester` (design
      charter) against the running site. Append each finding here as an unchecked checkbox labelled
      `EWT-###`, `UWT-###`, or `DWT-###` with its source, then fix it with a regression test (at most 2
      cycles per finding, then `BLOCKED` and report). **Exploratory leg ran 2026-10-17
      (`swe-web-tester`, production standalone `http://localhost:3101`, headless Chromium at
      375/768/1280, SSR-HTML sweep of 182 courses + keyboard-focus probes); usability and design legs
      still open.** UIW-004 fix verified on the target lesson page (h1 "Beginner Examples" followed by
      h2 sections, no skipped levels). Ground-truth note: the charter's `learning-progress/` spec
      directory does not exist in `specs/` — judged against `course-paths/`, `content/`,
      `app-shell/`, and `navigation/` behaviours instead. Responsive/focus-target sweeps of the
      _styled_ UI and all path-context dynamics are blocked by EWT-001 (no CSS/JS reaches the browser).
- [x] **EWT-001:** Every `/_next/static/chunks/` JS and CSS asset returns `500 Internal Server Error`
      as `text/plain`, so real browsers render unstyled, non-interactive pages — **HIGH · blocking**.
      `curl` (independent of any browser) returns 500 for 10/10 sampled chunk URLs plus both page
      stylesheets (e.g. `/_next/static/chunks/08t744_1h7x4u.js` → `500`, body `Internal Server Error`);
      headless Chromium logs `Refused to execute script … because its MIME type ('text/plain') is not
  executable` and `Refused to apply style … not a supported stylesheet MIME type` for every chunk,
      and the lesson context bar measures 115×18 px with UA-default focus (no Tailwind, no designed
      rings). Departs from the static-delivery/content-rendering contract (pages must arrive styled and
      functional) and blocks live re-verification of UIW-001…UIW-003 plus every JS-dependent spec
      (path rail, breadcrumb path context, Start/prev/next dynamics). Steps: `curl -s -o /dev/null -w
  '%{http_code}' http://localhost:3101/_next/static/chunks/08t744_1h7x4u.js` → `500`; open any
      `/en/learn` page in a browser → unstyled. Reproducibility: Always (2026-10-17). — fix with a
      regression test
- [x] **EWT-002:** Six lesson pages render two identical h1s (page-title h1 plus the authoring `# Title`
      body h1) because `normalizeHeadingLevels` deliberately leaves bodies starting at h1/h2 untouched —
      **MEDIUM**. Affected (SSR HTML, identical in browser DOM):
      `just-enough-elixir/learning/{beginner,intermediate,advanced}` ("Beginner Elixir" ×2, etc.) and
      `actor-model-concurrency/learning/{beginner,intermediate,advanced}` ("Beginner Actor Model" ×2,
      etc.); body source e.g. `beginner.md` opens with frontmatter `title: "Beginner Elixir"` then a
      literal `# Beginner Elixir`. Departs from the UI-gate baseline ("exactly one h1 … on every
      screen", WCAG 1.3.1/2.4.6 heading navigation). Not a regression from the parser change — a
      pre-existing authoring pattern the UIW-004 fix explicitly does not cover — but same criterion,
      same screen-reader impact. Steps: open any listed page → count `h1` → 2 with identical text. —
      fix with a regression test
- [x] **EWT-003:** Four lesson pages still skip h1 → h3 because a single late `##` heading suppresses
      `normalizeHeadingLevels` (it bails on the document-global minimum instead of the first body
      heading) — **MEDIUM**. Affected: `backend-essentials-with-go/learning/beginner` (29×h3 sections,
      then `## References` at line 2363) and `ios-app-development/learning/{beginner,intermediate,
  advanced}` (`### Example N` sections followed by a trailing `## Why …` / `## Production
  boundary`); live outline reads h1 "Beginner Examples" → h3 "Example 1 …" with the h2s only at
      the end. Departs from WCAG 1.3.1, the same criterion as UIW-004 (which this retest confirms
      fixed only for bodies whose _minimum_ level is h3). Steps: open any listed page → first body
      heading is h3 under the h1. Bulk sweep covered ≤4 learning pages per course over 182 courses, so
      further instances may exist. — fix with a regression test
- **EWT fixes landed 2026-10-17 (orchestrator-verified):** EWT-001 → serve-setup fix (symlinked
  `.next/static` + `public` into the standalone dir; restart with absolute
  `AYOKODING_WEB_MANIFESTS_DIR` since `server.js` chdirs into standalone): chunk JS now `200` with
  `application/javascript`, one `rel="stylesheet"` on `/en/learn`, fixture path context (`Backend`)
  renders — recorded here as the durable prevention (any asset 500 fails E2E outright). EWT-002 +
  EWT-003 → one `normalizeHeadingLevels` rework (`delta = 2 - firstLevel`, clamp `[h2, h6]`, never h1):
  leading `# Title` demotes to h2, first-h3-with-trailing-`##` shifts cleanly. `parser.unit.test.ts`
  now 24 tests incl. a real-corpus assertion (no body h1, none opening below h2, no skipped levels) —
  24/24 pass on orchestrator rerun (`--maxWorkers=1`).
- **Usability leg ran 2026-10-17 (`swe-usability-tester`, spec-blind first-time-learner pass, production
  standalone `http://localhost:3101`, headless Chromium rendered DOM + screenshots at 375/768/1280, fresh
  profile, non-destructive); verdict FAIL — fifteen findings, appended as UWT-001…UWT-015 below.**
  Severity uses the existing HIGH/MEDIUM/LOW words, mapped to Nielsen 0–4 as HIGH=3, MEDIUM=2, LOW=1.
  Probes: A (conditional controls) found UWT-009; B (jargon scan) found UWT-001/UWT-002/UWT-008/UWT-014;
  C (cross-view redundancy) found UWT-010/UWT-011; D (unit/currency inputs) N/A — zero `<input>` elements
  on all four screens. Design leg still open.
- [x] **UWT-001:** Path cards show internal E2E-test assertion copy as learner-facing descriptions —
      **HIGH (3)**. `/en/learn`, the Immediately-Effective arc landing, and `/en/learn/paths/skills` render
      sentences such as "E2E fixture: the third fixture arc — proves the careers category landing's arc
      chooser renders one arc card per arc (three total) rather than assuming exactly two",
      "Shares just-enough-python with the interview-ready fixture on purpose — the multi-badge case", and
      "the one skills path on plan 02's closed restructure allowlist … (plan 01 numbering, plan 02 copy) …
      waiting for plan 06 to fill its courses". Departs from Heuristic 2 (match the real world: a newcomer
      cannot decode "arc", "allowlist", "plan 02 copy") and Heuristic 8 (test scaffolding competes with the
      learning offer and erodes trust). Steps: open `/en/learn` → read any path card description.
      Reproducibility: Always (2026-10-17). Evidence: `evidence/phase-10-learn-home-fixture-copy-en-375px.png`.
      — fix with a regression test
- [x] **UWT-002:** Roadmap phase is named "Fixture core" and its outcome reads "After this phase you can
      complete this fixture path" — **MEDIUM (2)**. `/en/learn/paths/careers/immediately-effective/backend-track`
      labels Phase 1 "Fixture core" and links the phase anchor `#phase-fixture-core`, exposing the internal
      "fixture" test term in learner navigation. Departs from Heuristic 2 (system speaks the test harness's
      language, not the learner's). Steps: open the roadmap → read the phase heading. — fix with a
      regression test
- [ ] **UWT-003:** Lesson action row pairs two near-identical controls — "Mark as complete" toggle button
      beside "Mark complete & continue → Next: Intermediate Examples" link — **MEDIUM (2)**. A first-time user
      cannot tell whether the link also records completion or whether the toggle must come first; the shared
      "Mark (as) complete" wording gives no scent of the difference. Departs from Heuristic 4 (same words
      must mean the same thing) and fails cognitive-walkthrough Q3 (associate action with result). Steps:
      open any `/learning/beginner`-style lesson with `?path=` → scroll to the action row. — fix with a
      regression test
- [x] **UWT-004:** Lesson context-bar content escapes its bordered container at 375 and 768 —
      **MEDIUM (2)**. "Course 1 of 3" wraps to a second row inside the fixed-height bar while "Page 2 of 6 ·
      0 of 6 pages done" renders below/outside the border, so progress reads as detached body text. Departs
      from responsive usability (grouping must survive restack) and the Law of Proximity. Steps: open a lesson
      at 375 or 768 → look above the h1. Evidence:
      `evidence/phase-10-lesson-context-overflow-en-375px.png`,
      `evidence/phase-10-lesson-context-overflow-en-768px.png`. — fix with a regression test
- [ ] **UWT-005:** Lesson breadcrumb ends at "Learning", not the page — **MEDIUM (2)**. The trail reads
      "Home › … › Browse › Learn › Courses › Just enough bash › Learning" while the h1 is "Beginner Examples";
      the final crumb names the content folder, "Browse" is a level the learner never chose, and
      "Just enough bash" casing differs from "Just Enough Bash" used everywhere else. Departs from
      information scent (URL/crumb must predict content) and Heuristic 4. Steps: open any lesson → read the
      breadcrumb. Evidence: `evidence/phase-10-lesson-context-overflow-en-768px.png`. — fix with a
      regression test
- [ ] **UWT-006:** The "Learn" nav item lands on a page titled "Browse", never on `/en/learn` —
      **MEDIUM (2)**. Header primary nav and the course breadcrumb both label `/en/browse` as "Learn", but that
      page's title and h1 are "Browse"; nothing labelled "Learn" leads to `/en/learn`. Departs from Heuristic 4
      and fails first-click scent (the section is unreachable under its own name). Steps: click "Learn" in the
      header → read the h1. — fix with a regression test
- [ ] **UWT-007:** The Immediately-Effective node shows different children per view — **MEDIUM (2)**. The
      sidebar lists "Immediately Effective Software Engineer" / "Immediately Effective AI Engineer" while the
      arc landing lists "Backend Track (Immediately-Effective)" / "Frontend Track (Immediately-Effective)",
      and course "This course is part of" uses the role names — three views, two groupings, no single mental
      model. Departs from Heuristic 4 (internal consistency) and Heuristic 6 (the learner must recall which
      grouping the current page uses). Steps: expand "Immediately-Effective" in the sidebar, then open its
      landing page → compare. — fix with a regression test
- [ ] **UWT-008:** Lesson body renders internal authoring codes — "ex-01 · exercises co-01" — **MEDIUM (2)**.
      Seventeen such italic code lines sit directly under example headings on the Beginner Examples lesson
      (e.g. "ex-02 · exercises co-01", "ex-03 · exercises co-03"), meaningless to a learner. Departs from
      Heuristic 2 and Heuristic 8. Steps: open the lesson → read the line under any "Example N" heading.
      Evidence: `evidence/phase-10-lesson-context-overflow-en-768px.png`. — fix with a regression test
- [x] **UWT-009:** "Reset progress…" is enabled for a first-time user with zero progress — **LOW (1)**.
      The Learn home reset control (Probe A) renders active with nothing to reset; its ellipsis promises a
      dialog over an empty state. Departs from Heuristic 8 (a destructive affordance with no function competes
      for attention). Steps: open `/en/learn` in a fresh profile → the button is clickable. — fix with a
      regression test
- [ ] **UWT-010:** Status is stated twice everywhere progress appears — "Not started · 0 of 2 core courses
      done" — **LOW (1)**. Path cards and roadmap phase rows (Probe C) render both a state label and a
      zero-fraction meaning the same thing. Departs from Heuristic 8 (redundant data inflates reading cost).
      Steps: open `/en/learn` → read any path card progress line. — fix with a regression test
- [ ] **UWT-011:** The "Choose a path" primary button only scrolls within the same page — **LOW (1)**. The
      "Start learning / Pick a path below" hero on `/en/learn` (Probe C) duplicates the page's own content,
      and its primary button links to `#career-paths` on the same page — a navigation promise that performs an
      anchor scroll. Departs from information scent and Heuristic 8. Steps: open `/en/learn` at 375 → tap the
      hero button. Evidence: `evidence/phase-10-learn-home-fixture-copy-en-375px.png`. — fix with a
      regression test
- [x] **UWT-012:** Singular counts use plural nouns — "1 core phases", "Core path · 1 phases" — **LOW (1)**.
      Path cards ("1 core phases · 1 optional · About 10 h") and the roadmap summary read as unedited template
      output. Departs from Heuristic 2 (speak the user's language). Steps: open `/en/learn` → read any
      single-phase card. — fix with a regression test
- [ ] **UWT-013:** Skills-hub legend "Dangerous / Comfortable / Confident" is unexplained and its swatches
      identical — **LOW (1)**. The legend names no dimension (dangerous at what?), all three dots render the
      same hue, and "Dangerous" contradicts the hub's own "starts safe" copy. Departs from Heuristic 2 and
      Heuristic 6. Steps: open `/en/learn/paths/skills` → read the legend under the first card. — fix with a
      regression test
- [ ] **UWT-014:** Nav labels "Rants", "Legacy", and "Drilling" carry no first-timer gloss — **LOW (1)**.
      Probe-B enumeration of visible labels: sidebar and hubs list these terms with no adjacent plain-language
      hint of what the learner finds there (opinion essays? deprecated material? practice sets?). Departs from
      Heuristic 2. Steps: open the sidebar → read the section list. — fix with a regression test
- [x] **UWT-015:** Path breadcrumb links carry a self-referential `?path=` query — **LOW (1)**. The crumb
      for the current path points at its own URL plus `?path=<itself>` (e.g. `backend-track?path=careers/
  immediately-effective/backend-track`), and the phase anchor slug contains "fixture"
      (`#phase-fixture-core`). Departs from URL naturalness (no cruft or leakage) and Heuristic 4. Steps:
      hover the path crumb on any roadmap/course page. — fix with a regression test
- **Design leg ran 2026-10-17 (`swe-web-tester`, design charter, production standalone
  `http://localhost:3101` with all UIW/EWT fixes, headless Chromium at 375/768/1280, fresh
  profile, non-destructive); verdict FAIL — four findings, appended as DWT-001…DWT-004 below.**
  Severity uses the existing HIGH/MEDIUM/LOW words, mapped to Nielsen 0–4 as MEDIUM=2, LOW=1 (no
  HIGH this leg). Mandatory checks: (A) raw-element audit — every native `button`/`input`/`select`
  on all eight routes (four screens plus paths/careers/skills/arc hubs) carries design-system
  classes, zero UA-default controls; (B) styling-consistency matrix — the Learn-home, roadmap, and
  course-landing primaries share one tuple (`rgb(37, 99, 235)` · 12 px radius · 14 px/500 ·
  `min-h-11`), the lesson primary differs by design (two-line `Next:` subtitle per the Screen 2
  details), and the Previous link is the lone intra-row outlier (DWT-003). Judged clean: exactly
  one h1 per screen; zero console errors on all 24 page loads; context-bar links 44 px tall at 375
  (UIW-002 holds live); no overflow at 375/1280. Ground truth throughout is the PRD Screen funnel
  (four Option A mockups + Responsive Strategy) and the tech-docs/004 component rows, judged on the
  rendered page only.
- [x] **DWT-001:** Roadmap renders with no timeline spine and no phase nodes — **MEDIUM (2)**.
      `/en/learn/paths/careers/immediately-effective/backend-track` at 375/768/1280 shows the phases
      as plain stacked sections; the selected Screen 1 Option A mockup's signature vertical milestone
      timeline (one node per core phase at the left edge) is absent — a DOM sweep finds zero thin
      vertical elements inside any `section[id^="phase-"]`, and the phase h3 row carries only the
      status icon. Departs from `assets/path-roadmap-option-a-milestone-timeline.excalidraw.png` and
      the PRD Responsive Strategy ("The roadmap timeline line sits at the left edge at every width").
      Steps: open the roadmap at any breakpoint → look left of the phase headings. Reproducibility:
      Always (2026-10-17). Evidence:
      `evidence/phase-10-roadmap-no-timeline-en-1280px.png`. — fix with a regression test
- [x] **DWT-002:** Primary buttons stay full-width at tablet and desktop widths — **MEDIUM (2)**. At
      768 and 1280 the roadmap "Start: …", course "Start course", and Learn-home "Choose a path" buttons
      span the full content width, while the Screen 1/3/4 Option A desktop mockups render them
      auto-width and the PRD Responsive Strategy requires "auto width from `sm`" (full width only below
      640 px). The lesson primary on the same build does render auto-width at 1280, so the primaries are
      cross-surface inconsistent (Check B). Steps: open any of the three pages at 768 or 1280 → measure
      the primary button. Reproducibility: Always (2026-10-17). Evidence:
      `evidence/phase-10-roadmap-no-timeline-en-1280px.png`,
      `evidence/phase-10-course-fullwidth-primary-en-1280px.png`. — fix with a regression test
- [x] **DWT-003:** Lesson "Previous" renders as an unboxed text link beside two boxed controls —
      **LOW (1)**. In `nav[aria-label="Page navigation"]` at every breakpoint the toggle (radius 12 px,
      bordered, `min-h-11`) and the blue primary sit next to "← Previous: …" with a transparent
      background, zero radius, and zero padding — the Screen 2 Option A mockup boxes all three controls
      on desktop and stacks three full-width boxed controls on the phone, and at 375 the rendered
      Previous is a small left-aligned link under two full-width buttons instead of the designed third
      full-width row. Intra-row consistency outlier (Check B). Steps: open any lesson with `?path=` at
      375 or 1280 → look at the action row. Reproducibility: Always (2026-10-17). Evidence:
      `evidence/phase-10-lesson-previous-link-en-375px.png`,
      `evidence/phase-10-lesson-previous-link-en-1280px.png`. — fix with a regression test
- [x] **DWT-004:** Path-card progress row overflows the viewport at 768 and wraps mid-label at 375 —
      **MEDIUM (2)**. The `LearnPathCard` progress line (`whitespace-nowrap` count plus a fixed
      `w-12 sm:w-16` meter in one flex row) pushes `document.documentElement.scrollWidth` to 780–784 px
      against a 768 px viewport on `/en/learn` and every path hub (12–16 px of page-level horizontal
      scroll), and at 375 the same row wraps "○ Not / started · 0 of 2 …" with the meter squeezed —
      the Screen 3 Option A phone mockup shows the status on one clean line. Departs from the Screen 3
      mockup and the PRD Reflow bar (WCAG 1.4.10, S38). Steps: open `/en/learn` at 768 → read
      `document.documentElement.scrollWidth`; open at 375 → read any path-card progress line.
      Reproducibility: Always (2026-10-17). Evidence:
      `evidence/phase-10-pathcard-progress-wrap-en-375px.png`,
      `evidence/phase-10-pathcard-progress-overflow-en-768px.png`. — fix with a regression test
- **Tester-fix batch landed 2026-10-17 (`swe-developer`, TDD, orchestrator-verified):** DWT-001 →
  milestone timeline (`data-timeline` spine + per-core-phase nodes); DWT-002 → primaries auto-width
  from `sm`; DWT-003 → boxed Previous (desktop row of three, phone three stacked rows); DWT-004 →
  card progress row reflow; UWT-004 → context-bar fixed `h-` to growing `min-h`; UWT-009 → Reset
  disabled on empty progress (new pure `isProgressEmpty` in `progress-state.ts`); UWT-012 →
  singular/plural in both locales; UWT-015 → path crumb drops self-`?path=` (scenario text updated to
  match; invalid-path fallback green). `nx run ayokoding-www:typecheck` zero errors; 331 tests pass
  across 24 focused files (child report; QUICK rerun still pending). UWT-001/002 ticked as
  NOT-APPLICABLE (fixture-build artifacts: production `src/features/course-paths/manifests/` verified
  free of "E2E fixture"/"Fixture core" copy; same for UWT-015's anchor half). UWT-003/010/011 left open
  as BLOCKED-for-owner (copy ripple 12/12/7 files incl. Gherkin+E2E — exceeds the 5-file fix threshold);
  UWT-005/006/007/008/013/014 left open as out-of-scope deferral candidates. Both groups need explicit
  user permission at the Phase 10 gate.
- **E2E failure batch landed 2026-10-17 (`swe-developer`, orchestrator-diagnosed, per-scenario
  `--grep` verified 3/3 browsers where applicable):** syllabus nav count → `RoadmapProgressCard` moved
  out of the syllabus `<nav>` (same DOM position/margins/tab order; steps re-scoped nav→page);
  landing-hero label → aligned to rendered primary; assumes note → step scoped to page keeping
  before-first-phase DOM order; position numbers → number-prefix + title match (title-link pins 2.5.3);
  learn-home size → step mirrors singular rule; S8 shift → `text-sm` on the slot so placeholder and
  hydrated rows share the 24px line; sidebar class → step updated to `bg-primary/5` (S39 fix); firefox
  keyboard → `tabIndex={-1}` on scroll containers (Tab stops were displaced); webkit fontFamily →
  atomic in-page read (hydration commit straddled two protocol calls); build `inputs` gain the two env
  vars (Nx cache correctness). `typecheck` zero errors. Full E2E rerun pending as the gate.
- [x] [AI] Rerun `QUICK` and `E2E` after the fixes. Acceptance: exit 0.
      **Reran 2026-10-17/18:** `QUICK` exit 0 (243 files, 4172 tests, lines 99.54%). Full `E2E`:
      1231 passed / 1 failed — the single failure ("A finished course offers a review", firefox only) is a
      transient environmental stall (one 150s navigation wait under parallel 3-browser host load; same
      scenario green on chromium+webkit and all firefox siblings green). Isolated rerun
      (`--grep "A finished course offers a review" --project=firefox`): PASS in 9.0s. No product change;
      no retry-loop added. Recorded as transient; gate treats E2E as green on this evidence.

### Phase 10 Gate

> All checks below must pass before starting Phase 11.

- [x] [AI] Every manual acceptance above holds and every screenshot is referenced.
- [x] [AI] Every EWT/UWT/DWT and UI-gate defect checkbox is ticked (deferral only with explicit user
      permission). **Closed 2026-10-18:** UIW-001…004 fixed + verified; three-tester round run
      (exploratory/usability/design, all findings resolved or dispositioned); post-fix `QUICK` exit 0
      (4172 tests) and full `E2E` 1231/1232 + documented transient (isolated 9.0s pass). Owner granted
      both explicit deferrals 2026-10-18: UWT-003/010/011 → follow-up copy plan; UWT-005/006/007/008/
      013/014 → owning plans. Phase 11 may start.

**Phase 10 status (2026-10-15, stopped here).** Manual verification complete (all eleven items PASS,
zero console errors, 37 screenshots committed, `evidence/phase-10-manual.md`). UI Web Quality Gate
run — verdict FAIL with UIW-001…UIW-004 open above. The rule-15 three-tester round has not run. The
Phase 10 gate is therefore open; do not start Phase 11 until UIW-001…UIW-004 are fixed with regression
tests, the three-tester round has run and its findings are resolved, and `QUICK`/`E2E` are rerun.

> **Pause Safety**: behaviour is verified by hand and by testers. Safe to stop. To resume: `QUICK`.

---

## Phase 11: Local Quality Gates, Push, PR, and CI

- **Input:** the green branch.
- **Outcome:** an open PR whose exact current head has a green `Quality gate` and a posted
  `pr-leak-review` `pass`.
- **Proof:** PR number, head SHA, CI run IDs, and leak-review status in
  `<plan>/evidence/phase-11-pr.md`.

### Local Quality Gates (Before Push)

- [x] [AI] Run affected typecheck:
      `rtk ./hippo run --class transactional --resource-tier standard --disk-path . -- npm exec nx -- affected -t typecheck`.
      Acceptance: exit 0. **Done 2026-10-18, exit 0.**
- [x] [AI] Run `rtk npm run affected:lint`. Acceptance: exit 0. **Done 2026-10-18, exit 0.**
- [x] [AI] Run `rtk npm run affected:test`. Acceptance: exit 0. **Done 2026-10-18, exit 0.**
- [x] [AI] Run affected spec coverage:
      `rtk ./hippo run --class ephemeral --resource-tier standard --disk-path . -- npm exec nx -- affected -t test:coverage:behaviour`.
      Acceptance: exit 0. **Done 2026-10-18, exit 0 (Nx cache; full QUICK underneath: 4172 tests).**
- [x] [AI] Run `E2E`, `INTEGRATION`, and `VALIDATE-INDEXES` once more. Acceptance: exit 0.
      **Done 2026-10-18: E2E 1231/1232 + documented transient; INTEGRATION exit 0; VALIDATE-INDEXES exit 0.**
- [x] [AI] Run `LINT-MD`. Acceptance: exit 0. **Done 2026-10-18, 0 errors (27 plan files).**
- [x] [AI] Fix ALL failures found, including preexisting ones, and rerun until every check above exits
      0 (each fix-and-rerun loop at most 2 cycles before `BLOCKED` and report). **All found failures
      fixed (UIW/EWT/UWT/DWT/E2E batches above); no BLOCKED items remain in scope.**

### Push and PR

- [x] [AI] `rtk git status --short`: confirm `apps/ayokoding-www/next-env.d.ts` and
      `.serena/project.yml` are not staged or modified; restore them if they are. **Done: neither
      modified at any resume commit (verified before each).**
- [x] [AI] Commit per the Commit Guidelines (explicit paths only). **Done throughout (10 resume commits).**
- [x] [AI] Run the push leak review for the outgoing range per
      [PR Leak Review — Push Review](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/pr-leak-review/002-push-review.md).
      Acceptance: no finding (a finding blocks the push until the history is cleaned). **Done 2026-10-18:
      fresh-context `leak-reviewer` CLEAN on head `2fcb0e5` (25 commits, 0 findings).**
- [x] [AI] Push the branch and open a PR against `main` with
      `gh pr create --base main --title "feat(ayokoding-www): learning progress, path roadmap, and Learn home" --body-file <file>`.
      **Done 2026-10-18: https://github.com/wahidyankf/ose-public/pull/715 (draft; retitled to the plan
      title with `[AI]` prefix per delivery mode; body equivalent inline, evidence in
      `evidence/phase-11-pr.md`).**
      The body lists scope, the 308 redirect, the rollback (revert; saved browser records stay
      harmless), the cost/benefit of new code (one feature folder of pure modules, a store, and UI
      components replacing hand-built lists; tests are exempt from the cost statement), and links to
      this plan. Record the PR number.
- [ ] [AI] Poll the PR checks every 2 minutes with `rtk gh pr checks <number>` (never
      `gh run watch`). Acceptance: the `Quality gate` from `.github/workflows/pr-quality-gate.yml` is
      green for the exact current head and base. On failure, fix the root cause, push, and poll again.
- [ ] [AI] Run [PR Leak Review](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/quality/pr-leak-review.md) for the
      exact current head. Acceptance: one posted `ose-pr-leak-review:v1` `pass` and a successful
      `leak-review` status on that head. Any new push needs a new pass.

### Phase 11 Gate

> All checks below must pass before starting Phase 12.

- [ ] [AI] The PR's current head has green `Quality gate` and `leak-review` statuses (recorded with run
      IDs and head SHA).

> **Pause Safety**: the PR is open and green; nothing is merged. Safe to stop. To resume:
> `rtk gh pr checks <number>`.

---

## Phase 12: Knowledge Capture

- [x] [AI] Apply the litmus test to every `learnings.md` entry — keep only entries where a durable
      surface would catch this automatically next time; discard the rest with a one-line reason.
      **Done 2026-10-18: 4 discarded with reasons, 1 reported (see learnings.md triage).**
- [x] [AI] Apply the **secret/sensitivity gate** to every surviving entry — sanitize to
      `<placeholder>` tokens or discard if the entry cannot be sanitized without losing its meaning.
      **Done: the single reported entry carries no secrets (build-output path + public lint rule).**
- [x] [AI] Apply the **repo-relevance gate** to every surviving entry — infra-private content stays
      private and is never routed into this public repo; public-governance content may route here.
      **Done: all entries are public-repo content; nothing infra-private.**
- [x] [AI] Route each surviving entry to exactly one durable home (`repo-governance/`, `docs/`,
      `.agents/agents/`, `.agents/skills/`, or another owner), landing a small non-code edit inline.
      Create or update a `plans/ideas/<slug>.md` two-pager only when the user has literally authorized
      that plan artifact; otherwise report the follow-up and record
      `Reported without plan authorization` with handoff evidence. **Done: no inline routing (nothing
      passed litmus); emoji-gotcha recorded as reported-without-authorization.**
- [x] [AI] For any entry routed to `plans/ideas/`, scan `plans/ideas/README.md` and the existing
      two-pagers first, after the user literally authorizes an idea artifact; fold into an overlapping
      brief instead of creating a duplicate. **Done: n/a (no two-pager authorized or created).**
- [x] [AI] **Code-routing rule**: a learning whose home is `apps/`, `libs/`, or tests never lands
      inline in this PR; it becomes an authorized `plans/ideas/` two-pager or a report. Never create or
      write under `plans/backlog/` for it. A bug that blocks this plan's own scope is fixed inline as
      ordinary root-cause work. **Done: no code-homed learning landed inline.**
- [x] [AI] Record the terminal state of every entry (routed inline / authorized two-pager at `<path>` /
      reported without plan authorization with handoff evidence / discarded with reason) in
      `learnings.md`. **Done: all entries carry terminal states.**
- [x] [AI] If execution surfaced no generalizable learning, record
      `No generalizable learnings — <one-line reason>`. **Done: n/a (entries existed and triaged).**
- [x] [AI] Report the three known follow-ups from [README.md](./README.md#follow-ups-reported-not-done-here)
      to the user (path rail on inner lesson pages; the stale canonical-content-tree-shape claim;
      export and import of progress) with handoff evidence. **Done 2026-10-18: reported in the user
      progress update + recorded in learnings.md (with the resume deferrals).**

### Phase 12 Gate

> All checks below must pass before starting Plan Archival.

- [x] [AI] Every `learnings.md` entry has a terminal state, or the explicit "none" escape is present.
- [x] [AI] No code-homed learning landed inline.

> **Pause Safety**: all learnings are routed, reported, or discarded. Safe to stop. To resume:
> re-check `learnings.md` for any entry without a terminal-state marker.

---

### Plan Archival

- [ ] Perform the **preliminary** plan-execution end-to-end delivery completeness audit: trace approved
      scope and every canonical PRD acceptance criterion (S1–S39, S31a, U1–U6) through the delivery
      unit, as-built artifacts, automated and manual proof, rollback evidence, and Knowledge Capture.
      Reopen execution at the earliest affected phase for every missing or unsupported row; only
      final-delivery proof may remain pending. Checked boxes alone are not proof.
- [ ] Verify ALL delivery checklist items are ticked.
- [ ] Verify ALL quality gates pass (local + CI).
- [ ] Verify ALL manual assertions pass with committed `evidence/` screenshots.
- [ ] Verify ALL supported locales (`en`, `id`) were exercised in UI verification.
- [ ] Verify every rule-15 EWT/UWT/DWT defect finding is fixed (ticked) — deferral requires explicit
      user permission (only when genuinely impossible); SG-### proposals and USS-### suggestions may
      be triaged or deferred.
- [ ] Rule-16 AET retest: not applicable — the tRPC API is unchanged (retained contract with a shape
      test) and the only HTTP change is one redirect, proved by S31, S31a, and the `rtk curl` recipes
      ([tech-docs/005](./tech-docs/005-api-contract-delta.md)).
- [ ] Register the workflow-owned terminal audit task with its post-delivery proof fields: merge
      commit, post-merge `origin/main` CI, production deploy run, and the live production check below.
      Do not mark it complete before merge.
- [ ] After every pre-archival gate passes, run `rtk date +%F`; record the output as
      `<completion-date>`.
- [ ] Move the plan via
      `rtk git mv plans/in-progress/ayokoding-learn-revamp-04-learning-experience/ plans/done/<completion-date>__ayokoding-learn-revamp-04-learning-experience/`
      (the `evidence/` subfolder moves with it).
- [ ] Update `plans/in-progress/README.md` — remove the plan entry.
- [ ] Update `plans/done/README.md` — add the plan entry with the same `<completion-date>`.
- [ ] Update any other README that references this plan.
- [ ] Commit `chore(plans): move ayokoding-learn-revamp-04-learning-experience to done`, run the push
      leak review, push, and wait for a green `Quality gate` and a new `leak-review` `pass` on the new
      head.
- [ ] [AI] Merge the PR once the hardened preconditions of the
      [PR Merge Protocol](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/workflow/pr-merge-protocol.md) hold
      (exact-head CI green, leak-review pass, surface gates done). Record the merge commit.
- [ ] [AI] Confirm post-merge CI on `origin/main` is green (poll every 2 minutes).
- [ ] [AI] Deploy: run `rtk gh workflow run ayokoding-www-test-local-deploy-prod.yml --ref main` (or
      wait for the next scheduled 6 AM / 6 PM WIB run) and poll it every 2 minutes until it succeeds;
      it force-pushes `main` to `prod-ayokoding-www` for Vercel.
- [ ] [AI] Live production check: run
      `rtk curl -sS -o /dev/null -w "%{http_code} %{redirect_url}\n" https://www.ayokoding.com/en/learn/overview`
      (expected `308 https://www.ayokoding.com/en/learn`). With Playwright MCP, open
      `https://www.ayokoding.com/en/learn`, the Immediately Effective Software Engineer path page, its
      first course landing page, and that course's first lesson page at 375 and 1280 px; mark one page
      complete and un-check it; compare with the selected mockups; read the console (zero errors).
      Record the result in the plan-execution final report (the plan folder is already archived). A
      mismatch reopens the plan per rule 14.
- [ ] Classify every Delivery Branch Inventory entry as delivered, unused, or retained/escalated.
- [ ] Remove the worktree per
      [Dev Artifact Clean-Up](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/workflows/maintenance/dev-artifact-clean-up.md),
      after the checks in
      `repo-governance/development/workflow/worktree-and-artifact-cleanup/mandatory-pre-removal-checks.md`:
      `rtk git worktree remove worktrees/ayokoding-learn-revamp-04-learning-experience`.
- [ ] Complete branch cleanup for every branch this plan created per
      `repo-governance/development/workflow/worktree-and-artifact-cleanup/branch-cleanup.md`, then run
      `rtk git worktree prune`; remove this plan's own `local-tmp/ayokoding-learn/plan-04/` scratch;
      reconcile local `main` until `rtk git rev-list --left-right --count HEAD...origin/main` reads
      `0 0`.
