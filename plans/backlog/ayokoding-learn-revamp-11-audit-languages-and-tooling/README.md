# AyoKoding Learn Revamp 11 — Audit of Language and Tooling Courses

Depends-on: [ayokoding-app-web]

> **Status:** Backlog. Do not execute until the user gives an explicit execution command and every predecessor declared in this README has completed, including the Podman migration and Go rewrite.
>
> **Plan quality gate:** not run yet, so no verdict exists. By the user's decision of 2026-10-09 it
> was not run while the plan was written; it runs at the start of execution, as the first item of
> Phase 0 in [delivery.md](./delivery.md#phase-0-worktree-environment-preconditions-and-baseline),
> with `max-cycles` 2.

**Amendment (retirement unit, 2026-12-11).** The retired Next.js app, its example-harness command-line tool and the old end-to-end homes were removed from the repository. Read this plan with these changes. The content lives in `apps/ayokoding-web/content` and is served by the Go app `apps/ayokoding-web`; its checks are `ayokoding-web:test:quick`, `ayokoding-web:test:integration`, `ayokoding-web-fe-e2e:test:e2e` and `ayokoding-web-be-e2e:test:e2e`. The example harness no longer exists, so no step requires a `run.yaml`, a harness exit code, a harness coverage report or a toolchain catalog entry. Where a step still names a harness command (`EX-VALIDATE`, `EX-SYNC`, `EX-SYNC-WRITE`, `EX-RECORD`, `EX-CHECK`, `EX-COVERAGE`, `SMOKE` or the `CLI` runner), the author's own check replaces it: run the unit's documented command from its folder, compare the output with the lesson's Output block, and record the command and its exit code in the progress log. Where a command, path or sentence reads "the retired Next.js app", the code it named no longer exists, and the owner must rewrite that step against `apps/ayokoding-web` (Go) or drop it before execution. Work whose whole purpose was the harness (converting units to `run.yaml`, harness spikes, harness CI measurement, toolchain additions) is void and the plan owner must re-scope it before execution starts.

AyoKoding has 32 courses on programming languages, engineering tools, and infrastructure that are real
courses, already on learning paths, but that do not meet the series definition of done. On 2026-10-09 they
held 705,141 words and 3,071 code files. 21 of them were short of their word floor by 305,207 words
in all. None had a `run.yaml`, so nothing proved that any example runs. 1,368 code fences and
792 output blocks were not tied to a file, and 494 anchors disagreed with the files
they point at. This plan audits all 32 and fixes them in place, so that every course is complete, checked by
its mode's quality gate and the Content Quality Gate, and green in plan 05's code harness.

## Scope

- **Audit and fix 32 existing courses** to the series definition of done (decisions 26 to 29): 10 in
  tools and practices, 14 programming-language primers, and 8 in infrastructure and operations. Each keeps its
  slug, mode, and place in every path; each meets its mode's floors for words, examples, diagrams, "Why It
  Matters", annotation, and a five-section drilling page of at least 5,000 words. See
  [tech-docs/002](./tech-docs/002-definition-of-done-and-targets.md).
- **Bring every example green in the harness.** 2,571 units (826 to create, 1,745 to convert)
  get a deterministic `run.yaml` and recorded output; lessons are tied to their files. Tools the sandbox cannot
  host are modelled or checked statically, and the lesson says so. 18 small spikes prove the hard cases first.
  See [tech-docs/003](./tech-docs/003-harness-conversion-design.md).
- **Fit the CI budget.** The plan's own load is the largest in the series. It measures the cost, carries a
  response ladder (more shards, a longer timeout), and adds no toolchain unless a budget rule passes. See
  [tech-docs/004](./tech-docs/004-toolchain-additions-and-ci-cost.md).
- **Keep prerequisites and the AI path correct.** Plan 02's lists are re-checked per course; three courses sit
  in the AI Engineer core, and a change that would alter that core is raised to the user, not made. See
  [tech-docs/005](./tech-docs/005-prerequisites-ai-core-and-integrity.md).
- **Guard the end state** (decision 40): five courses leave plan 09's filler baseline, and the author checks the
  mechanical floors of every audited course by hand. The retired content-shape test and its registry have no
  surviving Go equivalent, so this check is manual. The author records, per applicable course, each command run
  and its exit code; the target is 31 of 31 applicable courses.

## Non-Goals

- New courses and new topics (plans 06 to 10), and the other pre-existing courses (plans 12 and 13).
- The four courses of the three categories that other plans own: `build-your-own-git`, `just-enough-fsharp`,
  `lisp` (plan 09), and `capstone-concurrency-and-systems` (plan 08).
- Any path manifest, phase, or membership change, except the AI manifest on the exception in
  [tech-docs/005](./tech-docs/005-prerequisites-ai-core-and-integrity.md#the-ai-engineer-path-core).
- Any toolchain addition by default, any change to plan 05's contract, and any weakening of a harness check.
- Indonesian content: `content/id/**` stays untouched (decision 35).

## Dependency and Result

The live execution blockers are the Depends-on entries at the top of this README and the [plan-order graph](../../README.md#plan-order). Earlier series plans may provide useful merged inputs, but they do not add unlisted start conditions. Each plan retains its stated content ownership and delivery evidence.

## Series Context

This plan is row 11 of the 14-plan **AyoKoding Learn Revamp** series. Each plan is delivered from its own
worktree. Live execution follows the plan-order DAG; the "Depends on" column and graph show which live
predecessors must complete, while plans without an edge may run in parallel after the Go rewrite. The user resolved the series decisions on 2026-10-09; every decision this plan relies on is
copied into [brd.md](./brd.md#resolved-series-decisions-this-plan-relies-on).

| NN  | Plan suffix                               | Scope                                                                                                                     | Series inputs                            |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 01  | `navigation-and-display`                  | Strip `NN ·` title prefixes; path position numbers; sidebar auto-scroll; render fixes                                     | —                                        |
| 02  | `path-model`                              | Phases, goals, `assumes`, outline marker, prerequisite revision, closure checks, career copy                              | 01                                       |
| 03  | `catalog-and-metadata`                    | Course metadata schema and backfill, categories, catalog page, course landing header                                      | 01                                       |
| 04  | `learning-experience`                     | Browser progress, phase roadmap page, context bar, mark complete, Learn home                                              | 02, 03                                   |
| 05  | `code-harness`                            | Code-example harness: `run.yaml` contract, runners, Nx target, CI, quality-gate propagation (delivered and since retired) | —                                        |
| 06  | `accounting-courses`                      | Write 24 accounting courses; restructure both accounting paths in the same PR                                             | 02, 03, 05 (delivered and since retired) |
| 07  | `erp-courses`                             | Write 30 ERP courses; restructure both ERP paths in the same PR                                                           | 06                                       |
| 08  | `capstone-courses`                        | Rewrite 8 skeleton capstones                                                                                              | 02, 03, 05 (delivered and since retired) |
| 09  | `filler-rewrites`                         | Rewrite 8 templated filler courses                                                                                        | 03, 05 (delivered and since retired)     |
| 10  | `legacy-unique-migration`                 | Build courses for legacy topics without an equivalent; record the legacy-to-course map                                    | 03, 05 (delivered and since retired)     |
| 11  | `audit-languages-and-tooling` (this plan) | Audit and fix language and tooling courses                                                                                | 03, 05 (delivered and since retired)     |
| 12  | `audit-cs-systems-and-data`               | Audit and fix CS, systems, concurrency, distributed, database, and data courses                                           | 05 (delivered and since retired)         |
| 13  | `audit-product-security-ai`               | Audit and fix web, backend, mobile, security, AI, testing, architecture, product courses                                  | 05 (delivered and since retired)         |
| 14  | `legacy-removal`                          | Delete `learn/legacy`, add 308 redirects, repoint `docs/` links, update specs and tests                                   | 10 (+11–13 done)                         |

## How the Work Runs

The 32 courses are audited in 11 waves in prerequisite order, by at most three background agents at a time.
Each course goes audit, fix, mode quality gate, Content Quality Gate, and harness green, and every loop stops
after 2 cycles (the user's cap, 2026-10-09: "semua jadi 2 aja"). A course that still fails is marked BLOCKED,
restored to its baseline, reported, and the wave moves on; the user decides whether to retry, defer, or stop.
Each finished course is one commit, and the branch is pushed four times, with a draft PR from the first push,
so CI problems surface early. See [tech-docs/006](./tech-docs/006-execution-model.md).

## Go Rewrite Prerequisite

The [AyoKoding Go and htmx rewrite](../../done/2026-12-07__ayokoding-app-web/README.md) completed 2026-12-07; this plan starts unblocked on that front. This plan retains ownership of its AyoKoding content and source files. The Go rewrite may reconcile the merged results at its own delivery boundaries after this plan completes.

## Navigation

- [Business requirements](./brd.md)
- [Product requirements, Gherkin, and UI design funnel](./prd.md)
- [Technical design](./tech-docs/README.md)
- [Syllabus corpus (32 course briefs and a path note)](./syllabus/README.md)
- [Delivery checklist](./delivery.md)
- [Execution learnings](./learnings.md)
