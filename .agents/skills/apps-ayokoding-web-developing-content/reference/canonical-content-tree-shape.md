# Canonical Content Tree Shape

## Canonical Content Tree Shape

All new content under `apps/ayokoding-web/content/en/learn/` MUST follow the canonical four-layer hierarchy:

```
learn/<domain>/<area>/<topic>/
  _index.md       — section index
  overview.md     — orientation page (~150-400 words)
  by-concept/     — mental models and narrative explanations
  by-example/     — annotated code-first walk-throughs
  in-the-field/   — production-grade implementation guides
```

**Rules:**

- **Only three track names are allowed**: `by-concept`, `by-example`, `in-the-field`. No `concepts/`, `explanation/`, `foundations/`, `cases/`, `tools/` at leaf level.
- **`tools/` is legal as an area name** (e.g., `platforms/web/tools/fe-nextjs/`), but NOT as a track.
- **Every new topic directory must have at least `overview.md`**. Track folders (`by-example/` etc.) are optional until content is authored.
- **If a track folder contains only subdirectories** (no direct `.md` files besides `_index.md`), add an `overview.md` to ensure the parent page renders.

**Current top-level domains** (as of 2026-05-22):

- `software-engineering/` — 954+ files, areas: `programming-languages/`, `platforms/{linux,web,mobile}/`, `data/`, `automation-testing/`, `automation-tools/`, `infrastructure/`, `networking/`, `algorithms-and-data-structures/`, `system-design/`, `compilers-and-interpreters/`, `software-architecture/`, `development/`
- `artificial-intelligence/` — 55+ files, area: `tools/`
- `information-security/` — 45+ files, areas: `by-concept/`, `by-example/`, `roles/`, `tools/`
- `it-governance/` — 9+ files, area: `it-grc/`
- `business/` — 4+ files
- `personal-development/` — 50+ files (formerly `human/`), area: `tools/`

**Redirect map**: any new URL renames must be added to the `learnReorg` rules in `apps/ayokoding-web/internal/domain/redirect/redirects.go`.
