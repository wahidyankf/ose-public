---
description: The current per-project tag table, two worked tag-declaration examples, and the tag anti-patterns to avoid.
when_to_use: Use when copying an existing project's tag set as a template or checking a new tag set against known anti-patterns.
---

# Tag Convention — Tags, Examples, and Anti-Patterns

## Current Project Tags

| Project                   | Tags                                                                    |
| ------------------------- | ----------------------------------------------------------------------- |
| `ayokoding-cli`           | `["type:app", "platform:cli", "lang:go", "domain:ayokoding"]`           |
| `ayokoding-www`           | `["type:app", "platform:nextjs", "lang:ts", "domain:ayokoding"]`        |
| `ayokoding-www-be-e2e`    | `["type:e2e", "platform:playwright", "lang:ts", "domain:ayokoding"]`    |
| `ayokoding-www-fe-e2e`    | `["type:e2e", "platform:playwright", "lang:ts", "domain:ayokoding"]`    |
| `ayokoding-web`           | `["type:app", "platform:web", "lang:go", "domain:ayokoding"]`           |
| `ayokoding-web-be-e2e`    | `["type:e2e", "platform:playwright", "lang:ts", "domain:ayokoding"]`    |
| `ayokoding-web-fe-e2e`    | `["type:e2e", "platform:playwright", "lang:ts", "domain:ayokoding"]`    |
| `organiclever-www`        | `["type:app", "platform:nextjs", "lang:ts", "domain:organiclever"]`     |
| `organiclever-www-fe-e2e` | `["type:e2e", "platform:playwright", "lang:ts", "domain:organiclever"]` |
| `ose-www`                 | `["type:app", "platform:nextjs", "lang:ts", "domain:ose"]`              |
| `ose-www-be-e2e`          | `["type:e2e", "platform:playwright", "lang:ts", "domain:ose"]`          |
| `ose-www-fe-e2e`          | `["type:e2e", "platform:playwright", "lang:ts", "domain:ose"]`          |
| `ayokoding-data`          | `["type:lib", "lang:ts", "domain:ayokoding"]`                           |
| `fsharp-env-loader`       | `["type:lib", "lang:fsharp", "domain:config"]`                          |
| `ts-env-loader`           | `["type:lib", "lang:ts", "domain:config"]`                              |
| `web-ui`                  | `["type:lib", "lang:ts", "domain:ui"]`                                  |
| `web-ui-token`            | `["type:lib", "lang:ts", "domain:ui"]`                                  |

## Example: Complete Tag Declaration

A Go backend app declares all four dimensions:

```json
{
  "name": "ayokoding-web",
  "tags": ["type:app", "platform:web", "lang:go", "domain:ayokoding"]
}
```

A Go CLI owner follows the same four-dimension shape:

```json
{
  "name": "ayokoding-cli",
  "tags": ["type:app", "platform:cli", "lang:go", "domain:ayokoding"]
}
```

A library has no platform boundary, so it omits `platform:` and declares the other three:

```json
{
  "name": "ts-env-loader",
  "tags": ["type:lib", "lang:ts", "domain:config"]
}
```

A Next.js frontend app follows the same four-dimension shape:

```json
{
  "name": "ose-www",
  "tags": ["type:app", "platform:nextjs", "lang:ts", "domain:ose"]
}
```

## Anti-Patterns

- **Omitting required dimensions**: Every project must declare `type:` and `domain:`. Omitting them breaks graph queries and boundary rules that rely on these dimensions.
- **Inventing non-standard values**: Adding values outside the controlled vocabulary (e.g., `platform:express`, `lang:javascript`, `domain:internal`) fragments the tag space. Add new values only by updating this convention.
- **Using a non-prefixed format**: Tags must use the `dimension:value` prefix format (e.g., `type:app`). Bare tags such as `app` or `golang` are not queryable by dimension.
- **Adding a `stack:` dimension**: The four-dimension scheme captures type, platform, language, and domain. A separate `stack:` field duplicates `platform:` and `lang:` without adding information. Use the defined dimensions instead.
- **Tagging apps with `domain:tooling` when they belong to a product**: `domain:tooling` is for general-purpose dev utilities with no product affiliation. An app that serves a specific product must carry that product's domain tag.
