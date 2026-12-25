---
description: Explains tracked Serena indexing policy and ignored runtime state
when_to_use: Use when configuring semantic indexing for this checkout
---

# Serena Project Configuration

`project.yml` owns this checkout's language servers and search exclusions. Secret and environment-file patterns are excluded from indexing.

Caches, memories, logs, local overrides, and other runtime files stay ignored.
