# 010 — File Impact

Root-relative paths. Markers: `[N]` new, `[E]` edited, `[D]` deleted, `[G]` generated (never edited by hand).
Plans 03, 05, and 09 create some of the edited files; Phase 0 confirms each exists on `origin/main` under the name
shown, and records any difference. Unmarked rows are containers or files this plan leaves byte-for-byte unchanged.

## File-impact tree

```text
apps/ayokoding-web/
  content/en/learn/
    courses/
      claude-code-for-engineers/                       # [N] (48 new course directories total)
        _index.md                                                      # [N]
        overview.md                                                    # [N]
        learning/                                                      # [N]
          overview.md, beginner.md, intermediate.md, advanced.md   # [N] (By Example courses)
          overview.md, theme-a-....md .. theme-i-....md            # [N] (Annotated-Concept courses)
          code/ex-01-<slug>/ .. ex-NN-<slug>/                     # [N]
          code/jars.lock                                           # [N] only the 8 lock-bearing JVM-hosted courses (3 Clojure, 3 Java, 2 Kotlin)
          capstone/overview.md, capstone/code/                    # [N]
        drilling/                                                      # [N]
          overview.md                                                  # [N]
          code/kata-01-<slug>/{before,after}/ .. kata-NN-<slug>/  # [N]
      ... (47 more new course directories, listed in
           plans/backlog/ayokoding-learn-revamp-10-legacy-unique-migration/syllabus/courses/README.md)  # [N]
    legacy/                                             # untouched (read-only source material; FR11)
  src/
    # the retired Next.js app's src/ is gone; catalog counts are checked by hand
(retired TypeScript steps, checked by hand)
  course-metadata.steps.ts                               # [E] extended: 48 new slugs, new totals
  legacy-mapping.steps.ts                                # [N] mapping completeness + target resolution + legacy-untouched checks
specs/apps/ayokoding/www/behaviours/
  backend/content/
    legacy-mapping-completeness.feature                  # [N]
    legacy-migrated-course-completion.feature             # [N]
  frontend/course-paths/
    catalog-count-after-migration.feature                 # [N]
plans/backlog/ayokoding-learn-revamp-10-legacy-unique-migration/
  README.md, brd.md, prd.md, learnings.md, delivery.md   # [E] ticks and entries during execution
  tech-docs/001..011 + README.md                         # [E] ticks and entries during execution
  syllabus/
    README.md                                            # [E] ticks and entries during execution
    legacy-to-course-mapping.md                          # [E] ticks and entries during execution
    courses/README.md + 48 course brief files            # [E] ticks and entries during execution
local-tmp/ayokoding-learn/
  execution-ledger.md                                    # [N] appended: "## Plan 10 — legacy-unique migration" section (not committed to the PR; local execution state)
```

## What this plan's own commits touch

- `apps/ayokoding-web/content/en/learn/courses/<48 new slugs>/**` — new course content.
- The retired example-harness CLI's toolchains: no change in this plan (the toolchain additions are removed; see the README).
- the author's manual check of `course-metadata.steps.ts` (retired TypeScript step) — extended corpus assertions (230 total, new per-category
  counts).
- the author's manual check of `legacy-mapping.steps.ts` (retired TypeScript step) — new file, the mapping-completeness and
  legacy-untouched checks.
- `specs/apps/ayokoding/www/behaviours/{backend/content,frontend/course-paths}/*.feature` — the three new
  feature files in [prd.md](../prd.md#acceptance-criteria-gherkin).
- `plans/backlog/ayokoding-learn-revamp-10-legacy-unique-migration/**` — this plan's own folder.

## What this plan's own commits never touch

- `apps/ayokoding-web/content/en/learn/legacy/**` (FR11; verified by the legacy-untouched test).
- `apps/ayokoding-web/content/id/**` (decision 35).
- Any of the 182 pre-existing course directories (plans 11 to 13's job).
- Any of the 8 career/skills path manifest files (decision D7 in
  [tech-docs/009](./009-decision-records.md)).
- `.serena/project.yml`
  (worktree-local Serena state, never committed).
- `plans/backlog/README.md`.
