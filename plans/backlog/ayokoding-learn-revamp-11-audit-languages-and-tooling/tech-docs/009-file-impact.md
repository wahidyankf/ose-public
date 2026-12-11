# 009 — File Impact

Root-relative paths. Markers: `[N]` new, `[E]` edited, `[D]` deleted, `[G]` generated (never edited by hand),
and `[C]` conditional (made only if the stated trigger fires). Plans 02, 03, 05, 06, 08, and 09 create some of
the edited files; Phase 0 confirms each exists on `origin/main` under the name shown, and records any
difference.

## Tree

```text
apps/
├── ayokoding-web/
│   ├── content/en/learn/courses/<each of the 32 slugs>/
│   │   ├── _index.md                                                      [E] frontmatter only: prerequisites (if CP-1 changes them), estimatedHours
│   │   ├── overview.md                                                    [E] scope sentence, honest boundaries
│   │   ├── learning/
│   │   │   ├── overview.md                                                [E] "Examples by Level", scope and dependents sentences
│   │   │   ├── *.md (beginner, intermediate, advanced, or themed pages)   [E] lessons: anchors, Why It Matters, annotations, diagrams
│   │   │   ├── *.md                                                       [N] new pages where a word floor needs them
│   │   │   ├── capstone/{overview.md [E], code/** [N or E]}               code courses
│   │   │   └── code/
│   │   │       ├── ex-NN-<slug>/**                                       [N] 826 units to create across the plan (see 003)
│   │   │       └── ex-NN-<slug>/run.yaml, expected/*.txt                 [N] for the 1,745 units to convert, plus code edits [E]
│   │   └── drilling/
│   │       ├── overview.md                                                [E] five standard sections, 5,000 words
│   │       └── code/kata-NN-<slug>/{before,after}/**, run.yaml            [N or E]

├── ayokoding-web/manifests/careers/immediately-effective/ai-engineer.json   [C] only on the AI-core exception (005)
├── ayokoding-web/content/en/learn/paths/careers/immediately-effective/ai-engineer/_index.md            [C] same trigger
├── retired TypeScript test: careers-ai-manifest (plan 08), checked by hand   [C] same trigger
specs/apps/ayokoding/www/behaviours/backend/content/
├── audited-course-completion.feature                                      [N]
└── README.md                                                              [E] list the new feature
.github/workflows/
└── pr-quality-gate.yml                                                    [C] void: the `examples-plan` job was retired with the harness
.agents/skills/apps-ayokoding-web-developing-content/reference/
├── code-example-harness.md                                                [E] rule TC1 beside the illustration rule (plan 05's module)
└── course-quality-guards.md                                               [E] rule TC2 beside FILL1 and FILL2 (plan 09's module)
<generated harness routes for the skill above>                             [G] from `./rhino harness adapters generate`
repo-governance/development/quality/gate-adapters/ayokoding-web.md        [E] extend the existing pointer sentences for TC1 and TC2
plans/
├── backlog/README.md, in-progress/README.md, done/README.md               [E] promotion and archival only
└── in-progress/ayokoding-learn-revamp-11-audit-languages-and-tooling/
    ├── delivery.md, learnings.md                                          [E] ticks and entries
    └── evidence/                                                          [N]
        ├── phase-*.md, *.png                                              [N]
        ├── harness-measurements.md                                        [N] spike seconds, shard table, ladder rungs
        └── execution-summary.md                                           [N] the ledger table and the coverage report, committed
```

The 32 course folders hold about 249 Markdown files today; the plan adds pages where a word floor needs them
(for example the capstone of `capstone-forge-ready`, which is one page today). The count of changed files is a
planning estimate of 8,000 to 10,000 ([006](./006-execution-model.md#commits-and-checkpoint-pushes)).

## What Each Course Commit Contains

| Path                                                           | Always?                            | Why                                                                         |
| -------------------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------- |
| `apps/ayokoding-web/content/en/learn/courses/<slug>/**`        | yes                                | The audited course                                                          |
| `apps/ayokoding-web/content/en/learn/courses/<slug>/_index.md` | yes                                | `estimatedHours`, and `prerequisites` if CP-1 changed them                  |
| the retired TypeScript test file (checked by hand)             | yes                                | The course's checklist row, committed GREEN                                 |
| the retired Next.js source (void)                              | five courses                       | Void with the retired baseline (plan 09's ratchet)                          |
| Regenerated `_index.md` files that belong to the course        | when index generation changes them | Indexes are regenerated by the coordinator once per wave, never by an agent |

## Not Touched

- `apps/ayokoding-web/content/id/**` (series decision 35).
- The other courses that plans 12 and 13 audit, the accounting and ERP courses, the capstones, and the
  courses plans 09 and 10 write.
- Every path manifest and path page, except the AI exception above.
- `.serena/project.yml` (never committed; restored if a tool rewrites it).
- `.env.prod`, `.env.stag`, and every other `.env*` file (never touched).
- The retired example-harness CLI's toolchains (no toolchain is added by default; decision D9).

## Architecture Documents

`specs/apps/ayokoding/www/architecture.md` describes one `web` container and six bounded contexts. This plan
adds no container, component responsibility, relationship, or boundary: it changes content and data, adds one
test-support file, and, only if a rung of the CI ladder triggers, changes a shard count or timeout in existing
workflow and CLI code. The C4 reconciliation in [../delivery.md](../delivery.md) therefore records "no change"
with this reason, after reading the as-built document and any C4 document plan 05 added for the retired example-harness CLI.
