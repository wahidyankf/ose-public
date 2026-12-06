---
description: Committed generated mirrors belong on the ledger and must land in the same commit as their canonical source, never a follow-up sync commit
when_to_use: Use whenever you edit a file under the canonical `agents/` or `.agents/skills/` directories, or any other file that has a generated mirror or derived artifact.
---

# Standard 9: Generated Mirrors

## Standard 9 — Generated Mirrors Belong on the Ledger and in the Same Commit

`agents/` and `.agents/skills/` are the canonical hand-authored agent and Skill sources the
adapter generator reads; `repo-config.yml` `harness:` declares which routes it emits. The skill routes under
`.claude/skills/`, with their `catalog.json` and `provenance.json`, are committed. Agent routes are
[machine-local](../../../conventions/structure/multi-harness-binding/machine-local-adapters.md): Git ignores them, so
they never reach a ledger or a commit. Secondary binding roots also hold hand-maintained paths the generator does not
own.

Rhino provides the generators:

| Command                             | What it does                                                    |
| ----------------------------------- | --------------------------------------------------------------- |
| `./rhino harness adapters generate` | Regenerates every generated adapter in one declared transaction |
| `./rhino harness adapters validate` | Byte-parity check of committed adapters against the emitter     |

The `harness-adapters` registry gate runs `validate` on the pull-request surface, so a stale committed adapter fails the
pull request that carries it. The generation hooks refresh only the ignored agent adapters. The obligations follow:

1. **Put the committed mirrors on your ledger.** Generated is not unaccounted-for. Editing a canonical skill rewrites
   its committed route and the `catalog.json` and `provenance.json` beside it; Standard 6's reconcile must expect them.
2. **Source and mirror land in the same commit — always.** A commit where they disagree is a broken
   tree for whoever checks it out, and fails the byte-parity guard for unrelated reasons.
3. **Regenerate before you commit.** No hook does it for the committed files. After editing a canonical source, run
   `./rhino harness adapters generate` and stage its tracked output with that source.
4. **Verify rather than assume.** `./rhino harness adapters validate` is the all-harness check. Run
   it after every canonical-source edit, before committing, rather than waiting for the gate to
   reject the commit.
5. **Never hand-edit a generated mirror.** A direct edit to generator output is overwritten by the next generate. A
   path the generator does not write is hand-maintained and edited in place. For one the
   [platform catalog](../../../../docs/reference/platform-bindings.md#ownership-classes) classes `vendored`, see
   [the two vendored subclasses](../../../glossary/vendored-exception-subclasses.md) first; that class is a review
   convention that nothing checks.

The same reasoning covers every other generated artifact — lockfiles, coverage manifests, emitted
spec stubs. Record the generating command, and let its declared outputs ride in the same commit.
