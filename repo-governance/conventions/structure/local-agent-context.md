---
description: >-
  Keeps one machine's facts (where other projects and notes are, and which other machines may take work) in an ignored,
  validated file that agents read through a listing command and never publish.
when_to_use: >-
  Use when a task needs another repository, a notes folder, or another machine, or when adding an entry to this
  machine's agent context.
---

# Local Agent Context

Facts about one machine that an agent needs live in `agent-context.local.yml` at the repository root. Git ignores it.
The agent reads them with `./rhino context list` instead of guessing a path or a host name, and no tracked file names
them. Adopted by explicit copy from the shared catalog (commit `43d7a58`).

## What It Holds

| Key             | Holds                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------- |
| `projects_root` | optional: where this machine keeps projects                                                       |
| `contexts`      | places: `name`, `when_to_use`, `path`, `access`, and optional `notes`, `hosts`                    |
| `machines`      | dispatch targets: `name`, `when_to_use`, `ssh`, `path`, and optional `notes`, `hosts`, `hostname` |

- `when_to_use` bounds when an entry may be used, and `access` says whether it may be written.
- `ssh` is an alias that the machine's own SSH configuration resolves, never an address.
- `hosts` limits an entry to named machines, so one synchronized file can serve several.
- Give each machine entry its `hostname`. The entry matching this machine is reported as `self` and is not a target.

## Requirements

1. When a task needs another place or machine, read the listing first, through
   [Use Local Context](../../workflows/maintenance/use-local-context.md).
2. `context: none` means this machine declares nothing: ask, or do without. Never substitute a guess.
3. Obey each entry's `when_to_use` and `access`. A listed place still follows its own repository's rules, and no entry
   widens what [Env File Access](../security/env-file-access.md) or
   [Production Data Access](../security/production-data-access.md) allow.
4. Do not open the file directly. The listing is validated and filtered for this machine.
5. Never commit the file, and never copy a value from it or from the listing into a commit, pull request, issue, log, or
   other published text.
6. [Remote Dispatch](../../development/practice/resource-aware-development/remote-dispatch.md) takes its targets only
   from the listing's `machines`.

## The Example

[`agent-context.local.example.yml`](../../../agent-context.local.example.yml) holds made-up names, paths, and hosts, and
the adapter validator checks it. Copy it to `agent-context.local.yml`, edit the copy, and keep it writable by its owner
only. A linked worktree without its own file reads the primary checkout's.

## Enforcement

The staged-path guard and the adapter validator refuse a staged or tracked context file, and the listing refuses an
invalid one. Reading the listing before guessing, obeying an entry, and keeping its values unpublished are unenforced by
decision: they depend on what a task needs and what a text means, which review judges.
