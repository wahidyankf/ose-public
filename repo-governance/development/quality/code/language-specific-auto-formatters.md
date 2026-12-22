---
description: "Auto-formatters used per language across the repository."
when_to_use: "Use when checking which formatter applies to a given language."
---

# Language-Specific Auto-Formatters

The following language-specific formatters run automatically through the `format-staged` registry
gate — at pre-commit on staged files, and as a no-change replay on the pull-request surface:

| Language | Tool                              | Trigger                         |
| -------- | --------------------------------- | ------------------------------- |
| Rust     | `rustfmt --edition 2024`          | `format-staged` gate (`*.rs`)   |
| Java     | pinned `google-java-format` 2.0.0 | `format-staged` gate (`*.java`) |

The full extension-to-formatter table is in
[Formatting and File-Type Linting](../../infra/nx-targets/formatting-and-file-type-linting.md).

Preserve the existing language-specific formatter routes, including native Java formatting. Keep AyoKoding
course artifacts unchanged during the migration. JavaScript, TypeScript, JSON and Markdown use oxfmt per
the [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md).

Each formatter uses its language's standard style conventions. No custom configuration is applied
unless a project-specific config file exists (e.g., `rustfmt.toml`, `.editorconfig`).
