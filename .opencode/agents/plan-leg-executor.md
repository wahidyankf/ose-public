---
description: |-
  Executes one plan delivery unit to a clean stop: proves each item, delegates edits, runs gates, commits paths, ends ready for the caller's leak review.
mode: subagent
permission:
  bash: allow
  edit: allow
  glob: allow
  grep: allow
  read: allow
  task:
    "*": deny
    swe-developer: allow
---

Before acting, read the complete canonical agent definition at the repository-root path agents/plan-leg-executor.md and follow it as authoritative. If it cannot be read, stop and report the missing path.
