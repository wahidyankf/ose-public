# ts-web-ui Specs

The behavioural corpus for [ts-web-ui](../../../libs/ts-web-ui/README.md), the shared React component
library.

A library owns exactly one surface, so the three corpus entries sit directly under the library
root rather than under an owner directory — see
[Logical Owner Corpus](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/conventions/structure/specs-directory-structure/logical-owner-corpus.md).

## Structure

```
specs/libs/ts-web-ui/
├── README.md
├── architecture.md     # the current, as-built library
└── behaviours/          # Gherkin feature files, one folder per component
```

## Adapters and Targets

```bash
nx run ts-web-ui:test:unit
nx run ts-web-ui:test:integration
nx run ts-web-ui:test:behaviour:coverage
```

The Unit adapter consumes every scenario through the matching `*.steps.tsx` files under
`libs/ts-web-ui/src/`. The Integration adapter under `libs/ts-web-ui/tests/integration/` drives Chromium against
Storybook, the library's genuine public browser boundary. `test:behaviour:coverage` runs RHINO's
shared static check and validates both adapters without executing them. The library has no e2e level
because it owns no deployed site or served origin.

- [Architecture — ts-web-ui](./architecture.md) — The current, as-built shared React component library
- [Behaviours — ts-web-ui](./behaviours/README.md) — Gherkin feature files, one folder per component
