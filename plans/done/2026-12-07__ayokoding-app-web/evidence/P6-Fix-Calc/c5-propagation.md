# P6-Fix-Calc: C5 propagation

## No rule changes

The unit changes no normative surface. The check compares this branch with `origin/main` for the governance paths:

```text
git diff --name-only origin/main HEAD -- repo-governance AGENTS.md CLAUDE.md .agents repo-config.yml agents docs/reference
```

The output is empty. The branch's 55 changed files against `origin/main` are the app, the specs, the harness support,
and the plan evidence of this unit and of `P6-Fix-Learn`; none is a rule file.

## App README

`apps/ayokoding-web/README.md` gets one calculator bullet, which names the figures, the savings sort (`sort` field), and
the form. The two old bullets about the Learn and parity pages are not touched. The file is 950 words against the 950
budget (`wc -w`), at the limit. The "Parity tools" paragraph and the calculator bullet are the only edits by this unit.

## Architecture spec

`specs/apps/ayokoding/web/architecture.md` describes the htmx fragment endpoints in general terms (line 12). The new
trigger-aware decode (`HX-Trigger-Name`) and the sort field are behaviour inside the codec, not a change to the
as-built boundary, so the architecture spec is not edited.

## Validators

- `./rhino governance word-budget validate`: `c5-word-budget.raw.txt` (exit 0).
- `./rhino md readme-index validate`: `c5-readme-index.raw.txt`.
