---
description: Indexes the repository-owned OpenCode plugins
when_to_use: Use when locating OpenCode native hooks for this checkout
---

# OpenCode Plugins

[`agent-policy.ts`](agent-policy.ts) registers an `execute.before` tool hook with the OpenCode plugin host. Before each
tool call, it asks the [shared client](../../scripts/agent-policy-client.ts) for a decision from the
[repository endpoint](../../scripts/agent-policy-hook.sh). A decision other than allow refuses the call. Protected-path
data lives in [repository agent policy](../../.agents/agent-policy.json).

[`generate-adapters.ts`](generate-adapters.ts) runs the [adapter generator](../../scripts/generate-local-adapters.sh)
when OpenCode loads this project and when it creates a session.

[Its test](../../scripts/opencode-agent-policy.test.sh) runs in the `harness-adapters` gate against a fake host context.
