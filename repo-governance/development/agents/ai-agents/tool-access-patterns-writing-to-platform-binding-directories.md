---
description: "Defines which tools an agent needs when it writes to a canonical source directory such as agents/."
when_to_use: Use when an agent's frontmatter tools list needs to support writing to a platform binding directory.
---

# Tool Access Patterns — Writing to Platform Binding Directories

Use normal file-editing tools for hand-maintained paths: canonical sources and the binding files the generator does
not write. Platform authorization permits the operation; it does not override ownership. Never hand-edit generator
output. Use bulk substitution only for mechanical changes within editable paths.

**Applies to**:

- Creating or updating canonical agents in `agents/`
- Creating or updating canonical skills and references in `.agents/skills/`
- Updating source-owned indexes
- Maintaining a hand-maintained binding file in place

**Sync requirement**: After editing canonical sources, run `./rhino harness adapters generate` and commit
every changed tracked mirror with its source; agent adapters are machine-local and never committed. The generator leaves hand-maintained
paths alone.
