---
description: >-
  Keeps shared harness policy committed while each person binds their own models and efforts in an ignored override
  file, with a tracked made-up example, a commit guard, and a linked-worktree fallback.
when_to_use: >-
  Use when a contributor wants another model or effort than the committed one, when changing the override example, or
  when generation refuses a local file.
---

# Local Configuration

The repository commits its harness policy in [`repo-config.yml`](../../../repo-config.yml). How one person wants an
agent to run on their machine goes in `repo-config.local.yml`, which is never committed. Without it, everyone gets the
committed values. Adopted by explicit copy from the shared catalog (commit `43d7a58`).

## What the Override May Change

| Key                       | Binds                                         |
| ------------------------- | --------------------------------------------- |
| `agent_tiers.<tier>`      | a model, with an optional effort, per profile |
| `agents.<name>.tier`      | another declared tier for one agent           |
| `agents.<name>.<profile>` | a model and effort for one agent              |

Nothing else. Capabilities, constraints, dispatch lists, profiles, and gates stay committed, because a local change to
them would grant on one machine what review refused. The tiers are `ultra`, `plan`, `execution`, and `fast`.

For each agent and profile, the first of these wins: the agent's entry, the local tier, the committed tier, then no
pinned model. A binding replaces the committed model and effort together. A profile with no effort field takes a model
only.

## The Example

[`repo-config.local.example.yml`](../../../repo-config.local.example.yml) names made-up models for every profile. Copy
it to `repo-config.local.yml`, edit the copy, and run `./rhino harness adapters generate --local`. The adapter validator
fails when the example names a tier, profile, agent, or effort that does not exist.

## Never Committed

Git ignores `*.local.yml`, and the staged-path guard lists it, because an ignore entry does not stop a forced add. The
guard judges every path in the Git index, so it refuses a forced add before the commit, and in the pull-request gate a
file that was committed anyway.

## Reading the File

Adapter generation reads it. A linked worktree without its own file reads the primary checkout's, so one file serves
every worktree. RHINO refuses a primary file that another user owns or that its group or others may write; run
`chmod go-w` on it once. An unknown key, tier, profile, agent, or effort stops generation before any write, naming the
key and never the value.

HIPPO's own machine file, `hippo.local.json`, follows HIPPO's contract, not this one. The staged-path guard lists it
too, with the other [tool-local files](multi-harness-binding/machine-local-adapters.md#what-the-repository-declares).

## Enforcement

The staged-path guard refuses a local file that the Git index holds. The adapter validator refuses a tracked override or
context file, and a missing or invalid example. The closed key set keeps an override from loosening policy.
