# C5: README for the changed behaviour

The change is in `apps/ayokoding-web/README.md`, in the Layout section. One bullet now describes the Learn pages: the
Learn home, the course catalog, the course landing, the paths hub and category, the arc landing, and the path landing.
It names the Go file and the template each page uses, says that `coursepaths` now keeps each path's description, goals,
arc, phase kinds, and each course's hours estimate, and lists the progress island hooks that stay on these pages.

Every file the bullet names exists in the worktree (checked with `test -f`): `learn_cards.go`, `learn_catalog.go`,
`learn_course.go`, `learn_paths.go`, `learn_arc.go`, `learn_path.go`, and the templates `learn.html`, `catalog.html`,
`course.html`, `paths.html`, and `path.html`. The Learn home handler is in `server.go`.

The bullet states design parity as measured by the design-parity harness, with its evidence folder. It does not claim
the classes are closed: the residual rows P6L-01 to P6L-07 in `evidence/P6-Harness/design-parity-exceptions.md` are
pending the owner's decision.
