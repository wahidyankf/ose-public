---
description: Rule 9 — generation stays one-way by default, divergence is detected by content and never by timestamp, and promoting a mirror edit back into canonical source is a human-reviewed patch rather than an automatic write.
when_to_use: Read this when a hand edit made inside a generated mirror needs keeping, or when `harness adapters validate` fails and you are deciding which side to change.
---

# Rule 9 — Divergence Triage and Reviewed Promotion

**Generation is one-way by default.** A hand edit inside a committed generated mirror fails
`harness adapters validate`. Move the change into the canonical source by hand and regenerate. An edit to a
machine-local agent adapter is not reported and is lost at the next generation. Neither writes canonical source.

## Detection is by content, never by timestamp

`./rhino harness adapters validate` compares each committed generated adapter with the generator's output
bytes. It reads no modification time, and none may be reintroduced: **git does not store
modification times**, so in a fresh clone every file carries checkout time. A timestamp-based
detector reports the whole tree as simultaneously changed there, and reports nothing at all where an
editor preserved stamps. Content is the only signal that survives both.

Scope is the `generated` class alone. A `vendored` file covers two structurally different
subclasses — see [the two vendored
subclasses](../../../glossary/vendored-exception-subclasses.md) — and a `source` file is the
canonical input, not a subject of this check; see [Rule 8](./ownership-classes.md).

## The three outcomes

| Outcome          | Meaning                                | What to do                                          |
| ---------------- | -------------------------------------- | --------------------------------------------------- |
| in sync          | the mirror is what the generator emits | nothing; exit 0                                     |
| one side moved   | the mirror, or the canonical source    | copy a mirror edit into the source, then regenerate |
| both sides moved | both were hand-edited                  | **reconcile by hand; no automatic winner**          |

There is no fourth outcome and no automatic winner. When both sides moved, no correct automatic
answer exists, so none is guessed.

## Promotion is human-reviewed

Promotion is manual. A person copies a mirror edit into the canonical file by hand, then regenerates the mirror with
`./rhino harness adapters generate`. Cross-harness translation is lossy: the editing harness's schema may not carry
every canonical frontmatter key, so the person checks which keys the mirror cannot carry before the edit lands, because
a silent drop would be a data-loss event.

## Related

- [Rules 4-5](./rules-4-to-5.md) — the generation and parity guard this rule builds on
- [Rule 8](./ownership-classes.md) — the ownership classes that define which files this rule covers
