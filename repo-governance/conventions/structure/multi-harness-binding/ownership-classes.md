---
description: Rule 8 — every tracked file under a binding directory carries exactly one declared ownership class (generated, vendored, or source), with no fourth class and no unclassified residue.
when_to_use: Read this when adding a file to a binding directory, when deciding whether a third-party payload belongs in the repository, or when `harness adapters validate` names a file you did not expect.
---

# Rule 8 — Total Ownership of Binding Files

Every tracked file under a binding directory carries **exactly one declared ownership class**. There
are three classes, there is no fourth, and there is no unclassified residue.

| Class       | Meaning                                                      | Enforcement                                                             |
| ----------- | ------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `generated` | Emitted from canonical source by `harness adapters generate` | must reproduce byte-for-byte; a hand edit fails validation              |
| `vendored`  | Third-party payload with no in-repo source                   | no byte guard; must survive regeneration untouched; requires a `reason` |
| `source`    | Hand-authored canonical input                                | the emitter refuses to write to it                                      |

## Why the rule exists

`.opencode/skills/` sat in a binding directory for months owned by nobody: generated from nothing,
declared vendored nowhere, excluded from the word budget by a comment. No check could tell it apart
from a file someone meant to keep, so its silence read as approval.

## How it is declared

The class of each path is recorded in the [Platform Bindings Catalog](../../../../docs/reference/platform-bindings.md).
Classification is **declared, never inferred**: inferring that "a file with no source counterpart must be stale" would
delete a committed third-party payload rather than report it.

A `vendored` declaration must carry a non-empty `reason`, because an exemption whose justification is
blank is indistinguishable from an oversight someone silenced.

## How it is enforced

`./rhino harness adapters validate` compares every committed generated adapter with the generator's output. Other
tracked files carry their class by convention, as the catalog records.

The `harness-adapters` gate runs this check on the pull-request surface.

## Partial ownership

A file may be **vendored with a delimited region** an emitter owns; no path here has that shape
today. `.codex/config.toml` is wholly vendored: its `mcp_servers`, `features`, and `[agents.<name>]` tables are
maintained by hand. A generated agent file is never registered, because those files are
[machine-local](./machine-local-adapters.md) and absent from a fresh clone. Half-ownership, where it exists, is stated
explicitly, never left implicit.

## Related

- [Platform Bindings Catalog](../../../../docs/reference/platform-bindings.md) — every path and its class
- [Rules 4-5](./rules-4-to-5.md) — the generation and parity guard this rule builds on
