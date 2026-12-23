---
description: How oxfmt and the applicable native formatters format repository files.
when_to_use: Use when configuring or debugging automated formatting.
---

# oxfmt — Code Formatting

The [JavaScript Toolchain Convention](../../../conventions/structure/javascript-toolchain.md) owns the
formatter requirements for JavaScript, TypeScript, JSON and Markdown. The repository uses oxfmt 0.82.0,
with a 120-column print width and explicit ignore patterns for generated and teaching artifacts that the
migration preserves. Other file types retain the applicable language-specific formatters.

The format-staged gate applies the formatter to staged paths. The pull-request oxfmt check verifies
formatting without writing files. See the [path-to-formatter table](../../infra/nx-targets/formatting-and-file-type-linting.md)
for the complete route and [Markdown Quality Standards](../markdown.md) for structural Markdown lint rules.
