---
description: >-
  Requires agent adapters to be generated on each machine and ignored, guarded against a forced add, and absent-safe for
  everything that reads them.
when_to_use: >-
  Use when adding a harness profile, or when a check, link, or tool configuration depends on an agent adapter, or when
  adapters disappear after a pull.
---

# Multi-Harness Binding: Machine-Local Agent Adapters

Agent adapters carry a person's model choices, so each machine generates its own and Git ignores them. Instruction and
skill adapters stay committed, because they carry no personal choice and a harness must find them in a fresh clone.
Adopted by explicit copy from the shared catalog (commit `43d7a58`).

## What the Repository Declares

1. **The switch.** `harness.machine-local` in `repo-config.yml` names the override and its tracked example. Every agent
   adapter family, with its `catalog.json` and `provenance.json`, is then machine-local.
2. **Overridable profiles.** Each profile names its model field and, where the harness has one, its effort field or
   suffix and the efforts allowed, per [Local Configuration](../local-configuration.md).
3. **Honest gaps.** A profile that cannot give a grant, denial, or constraint declares it unsupported. The agents that
   need it are not rendered for that profile, and each run names them. An unsupported item is never claimed as
   supported.
4. **Ignore entries** for every agent-adapter folder, the generator's transaction folders, and the local files. Never
   ignore a folder that also holds canonical sources. Formatter and linter ignore lists name the same folders.
5. **A staged-path guard**, `scripts/check-tracked-paths.sh`, before a commit and in the pull-request gate. Its list,
   `environment.staged` in `repo-config.yml`, covers the adapter folders where generation writes them; and, at the root
   and nested, the transaction folders, the local override and context files, `hippo.local.json`,
   `.claude/settings.local.json`, `.commandcode/settings.local.json`, `.commandcode/taste/`, and `.serena/`.
   `allowed` names each tracked file that a pattern would match. The guard judges every path in the Git index, per
   [Surface Placement](../../../development/quality/checks/test-and-gate-contract/002-surface-placement.md#c6-what-each-surface-holds):
   a pull-request checkout stages nothing.

## What Must Tolerate Absence

A fresh clone and a CI runner hold no agent adapter. Everything that reads one copes:

- a tool configuration registers no agent file that may be missing;
- no document links into a generated folder;
- a test that needs adapters generates them in a disposable copy first; and
- a formatter or linter ignores the folders, so local files never fail a gate.

Generation changes an existing file only when its own record lists it. A person's own file at an adapter path stops the
run with its name instead of being overwritten. An edit to a generated adapter is lost at the next generation, so edit
the canonical definition in `agents/`.

## Generating

`./rhino harness adapters generate --local` writes the machine-local families only; without `--local` it also rewrites
the committed instruction and skill adapters. The [generation hooks](adapter-generation-hooks.md) run the former. The
first pull past the commit that stopped tracking agent adapters **deletes** them from every other checkout, so run
generation there afterwards.

## Enforcement

The adapter validator refuses a tracked adapter, a tracked override or context file that the configuration declares, and
an invalid example. The staged-path guard refuses any forbidden path the Git index holds, staged or already committed.
Tolerating absence is held by running the gates from a fresh clone.
