---
description: Defines the evidence and authority boundary an agent must exhaust before asking the user, or before handing the user a step.
when_to_use: Use before asking the user for information, preference, or authority, or before listing a step as the user's, during repository work.
---

# Ask Last

## Purpose

Questions and handed-over steps should protect user-owned decisions and access, not outsource repository discovery or the agent's own work to the user.

## Standards

Before asking, exhaust the applicable instruction files, repository sources and indexes, version
history, safe read-only diagnostics, and bounded reversible assumptions. Reuse evidence already
collected in the current task or by a trusted delegated agent.

Ask only when the unavailable information or authority would materially change the outcome, make
the work unsafe, or authorize an irreversible or externally visible action. State the evidence,
the unresolved choice, and the consequence of each viable option.

Do not ask for a discoverable path, current implementation fact, documented default, or validation
command. Do not use this rule to guess security boundaries, destructive scope, product preference,
or authority to commit, push, deploy, publish, or create durable plan artifacts.

## Handed-Over Steps

**Hand over only what needs the user.** Before an agent lists, asks for, or hands the user a step
in any status update, final message, or question, it MUST confirm that the step needs the user's
own access, presence, or a new decision.

Reason: a listed step the agent could do, or one the user already decided, wastes the user's time
and misstates what blocks the work.

- Followed: each handed-over step names why only the user can do it.
- Violated: a handed-over step is one the agent's own access and tools could carry out.

**Do what is decided or doable.** An agent MUST carry out, rather than list as the user's, a step
the user has already approved or decided (in the conversation, an approved plan, or a recorded
decision), and a step it can carry out with its own access and tools.

- Followed: no handed-over step matches a recorded decision, and each doable step is carried out.
- Violated: a handed-over step matches a recorded decision, or the agent's own access could carry
  it out.

Authority the repository reserves to the user, such as to commit, push, or publish, is never
presumed from the agent's access. Until the user approves that action, it stays a step handed to
the user.

## Examples

- Search the repository and history for the existing storage abstraction before asking which one
  to use.
- Ask when two product behaviours remain equally supported by evidence and the choice changes the
  user-visible contract.
- The user has fixed every parameter of a step, and the agent's tools can carry it out. The agent
  carries it out and does not list it as a user step.

## Validation

This rule is unenforced by decision. Contextual review checks whether a question or a handed-over
step was necessary; adding a mechanical gate would require encoding unbounded task context.
