---
description: >-
  Gives every configurable value exactly one home (committed configuration, an ignored machine-local file, or the
  environment), chosen by who decides the value and who may read it.
when_to_use: >-
  Use when adding a setting, a path, a host, or a model choice, or when a value that differs between machines or people
  appears in a tracked file.
---

# Value Homes

Every configurable value has exactly one home. Choose it by who decides the value and who may read it, never by which
file is closest to hand. A value in the wrong home either imposes one person's choice on everyone, publishes a machine's
details, or hides a repository rule where review cannot see it. Adopted by explicit copy from the shared catalog (commit
`43d7a58`).

## The Homes

| Value                                                 | Home                                    | In history |
| ----------------------------------------------------- | --------------------------------------- | ---------- |
| a rule, gate, permission, or default everyone shares  | committed repository configuration      | yes        |
| one person's choice of an agent's model or effort     | `repo-config.local.yml`                 | never      |
| a fact about one machine that an agent needs          | `agent-context.local.yml`               | never      |
| the capacity one machine can spare to HIPPO           | `hippo.local.json`                      | never      |
| a value a program reads at run time, and every secret | the environment, or a real secret store | never      |

[Local Configuration](local-configuration.md) owns the override, [Local Agent Context](local-agent-context.md) the
context, and [Secrets and Env Standards](../security/secrets-and-env-standards.md) the environment values.

## Choosing a Home

Take the first answer that fits:

1. **Does it grant access to anything?** It is a secret. It never goes into a local file of this convention, even though
   that file is ignored.
2. **Would another contributor be wrong not to share it?** It is policy, and it is committed.
3. **Does an application or tool read it at run time?** It follows that program's environment or configuration contract.
4. **Is it how this person wants a shared tool to behave?** It goes in the local override.
5. **Is it about this machine, or what this machine can reach?** It goes in the local agent context, or in the local
   file of the tool that consumes it.

## Rules Every Local File Meets

- Git ignores it, a staged copy is refused, and no force makes it publishable.
- Only an example with made-up values is tracked, and it stays valid.
- It never loosens policy: no local value grants a capability, removes a restriction, or skips a gate.
- It holds no secret.
- Its values are never copied into a commit, pull request, issue, log, or other durable text, per
  [Public Outbound Safety](../security/public-outbound-safety.md).

## Enforcement

The staged-path guard and the adapter validator refuse a staged or tracked local file. Choosing the home is unenforced
by decision: it depends on what a value means, which review judges.
