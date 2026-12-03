---
description: An agent never directly connects to, queries, inspects, or changes a production data store; for production it hands a human the query or command to run manually.
when_to_use: Use before any task where an agent would directly read, query, inspect, or change data in a database or other data store that might be production.
---

# Production Data Access Convention

## Rule

An agent never directly connects to, queries, inspects, or changes a production database or other production data
store. This holds whether the agent uses a direct connection, a client CLI, an ORM, a script, or an MCP or database
tool. It holds for a read-only query too.

For production, the only permitted agent output is:

1. the query or command text, and
2. one line saying what it does and what result to paste back.

A human reviews the text and runs it manually.

**Reason**: Production data is real and cannot be undone by reverting a commit. A human review before any contact keeps
an agent mistake, or a read that exposes or loads live data, from reaching it.

## Scope

- **Production**: any database, cache, queue, object store, search index, or other data store that serves live users or
  holds real data, including its read replicas and backups.
- **Not production**: local databases, test databases, and ephemeral databases the agent created for the task.
- **Unsure**: treat the store as production and hand over the text.

## Not Covered

This rule limits only an agent's direct access to a production database or data store. It does not cover release or
deploy tooling the user has authorized (including its migration and convergence steps), health, readiness, and revision
probes, or local data such as a vault, local files, and local, test, and agent-created ephemeral databases.

## Observations

- **Followed**: the transcript shows query text and its one-line explanation handed to the human, and no command or tool
  call that opens a direct connection to the store.
- **Violated**: any agent-run command or tool call that opens a direct connection to a production store, including a
  read-only query.

## Hand-off Example

```sql
SELECT
  count(*)
FROM
  orders
WHERE
  status = 'failed'
  AND created_at > now () - interval '1 day';
```

This counts failed orders from the last day; paste back the single number it returns.

## Enforcement

Unenforced by decision. No mechanical check can tell a production store from a local one, or see a connection an agent
opens in its own session, so the rule relies on reading the transcript. Environment files with production credentials
stay under [Environment File Access](./env-file-access.md).

## Principles Implemented/Respected

- [Explicit Over Implicit](../../principles/software-engineering/explicit-over-implicit.md) — a human states and runs
  every production contact; an agent never reaches it by default.

## Related Documentation

- [Secrets and Environment-Variable Standards](./secrets-and-env-standards.md) — how secrets and environment files are
  handled.
- [Security Conventions](./README.md) — the other security rules.
