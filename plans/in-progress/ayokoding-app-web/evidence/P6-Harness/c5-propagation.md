# C5 propagation: P6-Harness

Search: `rtk proxy grep` over `docs`, `specs`, `repo-governance`, and `apps/ayokoding-web*` for `gap-report`, `cmd/parity`,
`parity inventory`, `pixel`, and `design-parity`. Each hit was read.

## Documents updated (each describes the pixel diff or the design-parity harness)

- `apps/ayokoding-web/README.md`: the parity-tools section lists `pixel-diff`, and the layout line names it.
- `apps/ayokoding-web/internal/parity/README.md`: the package scope names the pixel diff, and the file list has
  `pixeldiff.go` and the `runPixelDiff` note.
- `apps/ayokoding-web-fe-e2e/README.md`: the targets table lists `test:e2e:design-parity`, the layers note states the
  test-support reason, and the layout lists the design files and the server and dev-server notes.
- `specs/apps/ayokoding/web/architecture.md`: the parity boundary names the pixel-diff spawn from the fe home.
- `specs/apps/ayokoding/web/behaviours/README.md` and `specs/apps/ayokoding/web/behaviours/parity-tools/README.md`: the
  parity-tools scenarios include the pixel diff.

## No rule changes

`git diff --stat -- repo-governance .agents agents .claude docs` is empty on this branch. No governance rule, agent
definition, skill, or generated route changed, so no generator was run. The Naming Rules and the BDD standard were read,
not edited.

## Generated files

None regenerated. No `.agents/` source or generated adapter changed.

## Plan files

The P6-Harness checklist, the tech-docs, and the branch inventory were not edited here. The tick-off of this checklist is
recorded in `delivery.md`. The branch inventory row for `ayokoding-web-p6-harness` stays `planned` until C6.
