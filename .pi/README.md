---
description: Indexes the repository-owned Pi extensions and states what they need before Pi runs them
when_to_use: Use when locating the Pi session hooks or the Pi policy binding for this checkout
---

# Pi Binding

Pi reads the root `AGENTS.md` and `.agents/skills/` natively. Its agent adapters are generated into `.pi/agents/` on
each machine and ignored by Git. Pi itself starts no agent from that directory: a subagent extension that the user
installs reads it. An agent that needs web access is not rendered for Pi, which has no web tool of its own.

Pi loads these extensions only when it is started in the repository root and the user has trusted the project. A session
started in a subdirectory loads none of them.

## Contents

- [Policy binding](extensions/agent-policy.js) — Checks every model tool call against the
  [repository endpoint](../scripts/agent-policy-hook.sh).
- [Adapter generation](extensions/generate-adapters.js) — Generates this machine's agent adapters at session start.

[Their test](../scripts/pi-agent-policy.test.sh) runs in the `machine-local-tooling` gate. No live Pi session has
proved either extension; what was checked is that the loader of Pi 1.4.0 loads both without error.

## What the Policy Binding Refuses

- Whatever the [repository endpoint](../scripts/agent-policy-hook.sh) refuses: the paths that
  [the agent policy](../.agents/agent-policy.json) protects, and compute without a HIPPO boundary.
- A call to one of Pi's own tools that carries an argument the tool does not declare.
- `grep` with a glob that includes files; narrow with `path`, or give a glob that starts with `!`.
- Any call the endpoint cannot answer for.
