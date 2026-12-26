# Security Scanners

Static security scanners that the pull-request gates run from the root Python project. Their pins live in
[`pyproject.toml`](../../pyproject.toml) and [`uv.lock`](../../uv.lock), so every scanner runs through `uv run --locked`.

| Folder                          | Scanner | Scope                                                 |
| ------------------------------- | ------- | ----------------------------------------------------- |
| [`semgrep/`](semgrep/README.md) | Semgrep | JavaScript and TypeScript rules, and their rule tests |

Each scanner's accepted findings and skips are recorded in [security waivers](../../docs/reference/security-waivers.md).
