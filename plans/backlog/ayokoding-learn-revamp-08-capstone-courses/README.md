# AyoKoding Learn Revamp 08 — Capstone Courses

Depends-on: [ayokoding-app-web]

> **Status:** Backlog. Do not execute until the user gives an explicit execution command and every predecessor declared in this README has completed, including the Podman migration and Go rewrite.
>
> **Plan quality gate:** not run yet, so no verdict exists. By the user's decision of 2026-10-09 it
> was not run while the plan was written; it runs at the start of execution, as the first item of
> Phase 0 in [delivery.md](./delivery.md#phase-0-worktree-environment-preconditions-and-baseline),
> with `max-cycles` 2.

**Amendment (retirement unit, 2026-12-11).** The retired Next.js app, its example-harness command-line tool and the old end-to-end homes were removed from the repository. Read this plan with these changes. The content lives in `apps/ayokoding-web/content` and is served by the Go app `apps/ayokoding-web`; its checks are `ayokoding-web:test:quick`, `ayokoding-web:test:integration`, `ayokoding-web-fe-e2e:test:e2e` and `ayokoding-web-be-e2e:test:e2e`. The example harness no longer exists, so no step requires a `run.yaml`, a harness exit code, a harness coverage report or a toolchain catalog entry. Where a step still names a harness command (`EX-VALIDATE`, `EX-SYNC`, `EX-CHECK`, `EX-COVERAGE`, `SMOKE` or the `CLI` runner), the author's own check replaces it: run the unit's documented command from its folder, compare the output with the lesson's Output block, and record the command and its exit code in the progress log. Where a command, path or sentence reads "the retired Next.js app", the code it named no longer exists, and the owner must rewrite that step against `apps/ayokoding-web` (Go) or drop it before execution. Work whose whole purpose was the harness (converting units to `run.yaml`, harness spikes, harness CI measurement, toolchain additions) is void and the plan owner must re-scope it before execution starts.

AyoKoding has eight capstone courses that were planned as projects and are still empty outlines: a
coding agent, a pentest engine, a secure service, a data pipeline, a real-world delivery, two
concurrency capstones, and a leadership capstone. On 2026-10-09 each had three short pages and 216 to
395 words, with no lessons, no exercises, and no project. This plan writes all eight from scratch, as
full project courses with runnable, tested code (seven of them) and a graded project each, and then
gives the AI Engineer career path its goal, in the same PR.

## Scope

- **Write 8 courses** to the series definition of done (decision 27): each course is in one tutorial
  mode, Annotated Concept standard (7 courses) or its no-code sub-mode (1 course), chosen per course
  with a reason; it meets its mode's targets and the capstone contract (a project brief, milestones,
  acceptance criteria that name their proof, a rubric, and a reference solution), has a full drilling
  page, passes its mode quality gate and the Content Quality Gate with no blocking finding, and runs all
  its code green in plan 05's example harness. See
  [tech-docs/002](./tech-docs/002-capstone-course-contract-and-modes.md).
- **Re-run the prerequisite rubric** on the written courses: 9 edge changes (7 language primers, 1 course
  added, 1 removed), course-level coupling so that a later rewrite of a prerequisite cannot make a
  capstone wrong, and a readiness check before each course starts. See
  [tech-docs/003](./tech-docs/003-prerequisites-readiness-and-ordering.md).
- **Runnable code everywhere.** About 358 harness units over 7 code courses, each deterministic; the CI
  time budget is measured first and has a response ladder. See
  [tech-docs/004](./tech-docs/004-code-harness-and-determinism-design.md).
- **Safe security content.** The secure service, the pentest engine, and the real-world delivery capstone
  teach defence and auditable assessment in an offline fixture lab, with a written safety boundary and a
  deterministic scan.
- **Give the AI Engineer path its goal** (decisions 6, 7, 9): `capstone-build-your-own-coding-agent`
  becomes the goal, the core becomes the goal's prerequisite closure, and the manifest, the page copy,
  the frozen membership list, and the tests change. See
  [tech-docs/005](./tech-docs/005-ai-path-goal-and-closure.md).
- **Rebind the browser tests** that need a course shape or an outline status that no longer exists, with
  Unit proof over fixtures. See
  [tech-docs/006](./tech-docs/006-e2e-rebinding-and-testing-strategy.md).
- **Metadata.** All 8 courses drop `status: outline` and get plan 03's metadata, with a real
  `estimatedHours` from plan 03's drift test.
- **Guard the end state** (decision 40): a new content-shape test keeps every capstone filled, a new
  career-goals test keeps every career core a closure.

## Non-Goals

- The five other capstones (`capstone-first-working-software`, `capstone-forge-ready`,
  `capstone-full-stack-app`, `capstone-interview-loop`, `capstone-solid-core`), the two filler
  prerequisites, and every other course (plans 09 to 13).
- The accounting and ERP courses and paths (plans 06 and 07).
- Any change to plan 05's harness beyond a shard-count fix or a timeout change that the CI ladder
  requires, or to plan 04's roadmap code.
- Indonesian content: `content/id/**` stays untouched (decision 35).
- Live attack labs, real targets, and operational attack material of any kind.

## Flags for the User

These are choices this plan made on its own authority. None needs an answer to start, and each is easy
to change before execution.

1. **The AI core shrinks from 25 to 12 courses** (16 courses move to five named extension phases; 28
   courses stay on the path; `assumes` drops from 11 to 4). This follows decisions 6, 7, and 9: with a
   goal, the core is the goal's closure. Adding a second goal to keep more courses in the core is a
   one-line manifest change.
2. **Volume.** The courses follow the Annotated-Concept floor of 45 worked examples: about 23,000 words
   per code course and 18,000 for the no-code course, about 156,000 words and 358 code units in all.
3. **Cap of 2 cycles** on every gate and loop (the user's instruction of 2026-10-09). Sibling plans 02
   to 04 may still say 3 in places; this plan does not edit them.
4. **A possible gap in plan 05:** a capstone unit holds one toolchain, so two capstones use secondary
   units with identical copies of shared files. If plan 05 allows two toolchains in one unit, the copies
   go.
5. **Browser-test exemptions** are added to plan 03's "Start falls back to the first learning page"
   scenario and to the scenarios of plans 02 to 04 that open a real outline course, because after this
   plan no such course exists.
6. **No plan quality gate verdict exists yet.** It runs first in Phase 0.

## Dependency and Result

The live execution blockers are the Depends-on entries at the top of this README and the [plan-order graph](../../README.md#plan-order). Earlier series plans may provide useful merged inputs, but they do not add unlisted start conditions. Each plan retains its stated content ownership and delivery evidence.

## Series Context

This plan is row 08 of the 14-plan **AyoKoding Learn Revamp** series. Each plan is delivered from its own
worktree. Live execution follows the plan-order DAG; the "Depends on" column and graph show which live
predecessors must complete, while plans without an edge may run in parallel after the Go rewrite. The user resolved the series decisions on 2026-10-09;
every decision this plan relies on is copied into
[brd.md](./brd.md#resolved-series-decisions-this-plan-relies-on).

| NN  | Plan suffix                    | Scope                                                                                                                            | Series inputs                               |
| --- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| 01  | `navigation-and-display`       | Strip `NN ·` title prefixes; path position numbers; sidebar auto-scroll; render fixes                                            | —                                           |
| 02  | `path-model`                   | Phases, goals, `assumes`, outline marker, prerequisite revision, closure checks, career copy                                     | 01                                          |
| 03  | `catalog-and-metadata`         | Course metadata schema and backfill, categories, catalog page, course landing header                                             | 01                                          |
| 04  | `learning-experience`          | Browser progress, phase roadmap page, context bar, mark complete, Learn home                                                     | 02, 03                                      |
| 05  | `code-harness`                 | Delivered and since retired: the example-harness tool, its `run.yaml` contract, runners, Nx target, CI, quality-gate propagation | —                                           |
| 06  | `accounting-courses`           | Write 24 accounting courses; restructure both accounting paths in the same PR                                                    | 02, 03, 05 (05 delivered and since retired) |
| 07  | `erp-courses`                  | Write 30 ERP courses; restructure both ERP paths in the same PR                                                                  | 06                                          |
| 08  | `capstone-courses` (this plan) | Rewrite 8 skeleton capstones; give the AI Engineer path its goal                                                                 | 02, 03, 05 (05 delivered and since retired) |
| 09  | `filler-rewrites`              | Rewrite 8 templated filler courses                                                                                               | 03, 05 (05 delivered and since retired)     |
| 10  | `legacy-unique-migration`      | Build courses for legacy topics without an equivalent; record the legacy-to-course map                                           | 03, 05 (05 delivered and since retired)     |
| 11  | `audit-languages-and-tooling`  | Audit and fix language and tooling courses                                                                                       | 05                                          |
| 12  | `audit-cs-systems-and-data`    | Audit and fix CS, systems, concurrency, distributed, database, and data courses                                                  | 05                                          |
| 13  | `audit-product-security-ai`    | Audit and fix web, backend, mobile, security, AI, testing, architecture, product courses                                         | 05                                          |
| 14  | `legacy-removal`               | Delete `learn/legacy`, add 308 redirects, repoint `docs/` links, update specs and tests                                          | 10 (+11–13 done)                            |

## How the Work Runs

The courses are written in three batches in prerequisite order, by at most three background agents at a
time. Each course goes maker → mode quality gate → Content Quality Gate → harness green, and every loop
stops after 2 cycles (the user's cap, 2026-10-09: "semua jadi 2 aja"). The code of each reference
solution is built test first by `swe-developer`; the lessons are written by the Annotated-Concept
maker. A course that still fails is marked BLOCKED, reported, and the batch moves on; the plan then
stops for the user before the metadata and path phases. See
[tech-docs/007](./tech-docs/007-execution-model.md).

## Go Rewrite Prerequisite

The [AyoKoding Go and htmx rewrite](../../done/2026-12-07__ayokoding-app-web/README.md) completed 2026-12-07; this plan starts unblocked on that front. This plan retains ownership of its AyoKoding content and source files. The Go rewrite may reconcile the merged results at its own delivery boundaries after this plan completes.

## Navigation

- [Business requirements](./brd.md)
- [Product requirements, Gherkin, and UI note](./prd.md)
- [Technical design](./tech-docs/README.md)
- [Syllabus corpus (8 course briefs and the AI Engineer manifest specification)](./syllabus/README.md)
- [Delivery checklist](./delivery.md)
- [Execution learnings](./learnings.md)
