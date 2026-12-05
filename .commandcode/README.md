# Command Code Repository Binding

This directory holds repository settings and native agent routes for Command Code. `repo-config.yml` declares the
canonical leaf set and the RHINO emitter owns `.commandcode/agents/`; edit the canonical `agents/` and `.agents/skills/`
sources and regenerate. Those routes are machine-local: Git ignores them, and each machine generates its own. Roles that
dispatch nested agents remain canonical main-session instructions, rather than native leaves.

## Contents

- [Settings](settings.json) — One repository policy endpoint and existing reminder/formatter registrations.
- [Hooks](hooks/README.md) — Native policy transport and its synthetic checks.

No repository model or reasoning-effort pin is declared; a person may bind one in the ignored
[local override](../repo-governance/conventions/structure/local-configuration.md). Personal settings in `settings.local.json` and the entire
`taste/` learning tree stay outside Git and repository checks; learning remains enabled. See the
[platform catalog](../docs/reference/platform-bindings.md) for representation and runtime proof limits.

FERRET capture belongs to global configuration; repository settings contain no duplicate capture registrations.
