# ts-web-ui

Shared React component library for the open-sharia-enterprise monorepo. Built on shadcn/ui patterns with Radix UI primitives and Tailwind CSS.

## Components

### Base components

| Component | Source                               | Pattern                                                  |
| --------- | ------------------------------------ | -------------------------------------------------------- |
| Button    | earlier TypeScript site (reconciled) | CVA variants, 6 + 2 OL variants, 8 + 1 OL sizes, asChild |
| Alert     | earlier TypeScript site              | CVA variants, 3 + 3 OL semantic variants, role="alert"   |
| Dialog    | earlier TypeScript site              | Radix Dialog, portal, overlay, close button              |
| Input     | earlier TypeScript site              | focus-visible, aria-invalid, 44 px OL touch target       |
| Card      | organiclever-www (modernized)        | Subcomponents with data-slot                             |
| Label     | organiclever-www (modernized)        | Radix Label                                              |

### OrganicLever components

Components specific to the OrganicLever warm design system. Import
`@open-sharia-enterprise/ts-web-ui-token/src/organiclever.css` to activate the warm OKLCH palette.

| Component    | Props                                           | Description                               |
| ------------ | ----------------------------------------------- | ----------------------------------------- |
| Icon         | `name`, `size`, `filled`                        | 34-icon inline SVG set                    |
| Toggle       | `value`, `onChange`, `label`                    | Slide-switch, teal active state           |
| ProgressRing | `size`, `stroke`, `progress`, `color`, `bg`     | Circular SVG arc                          |
| Sheet        | `title`, `onClose`, `children`                  | Bottom-anchored modal, slide-up animation |
| AppHeader    | `title`, `subtitle`, `onBack`, `trailing`       | Back-button + title + optional trailing   |
| StatCard     | `label`, `value`, `unit`, `hue`, `icon`, `info` | Dashboard stat tile                       |
| InfoTip      | `title`, `text`                                 | ⓘ button opening a Sheet                  |
| HuePicker    | `value`, `onChange`                             | 6-hue swatch row                          |
| TabBar       | `tabs`, `current`, `onChange`                   | 60 px mobile bottom navigation            |
| SideNav      | `brand`, `tabs`, `current`, `onChange`          | 220 px desktop side navigation            |

## Usage

```tsx
import { Button, Card, CardHeader, CardTitle, cn } from "@open-sharia-enterprise/ts-web-ui";
```

## Development

```bash
nx run ts-web-ui:typecheck        # Type checking
nx run ts-web-ui:test:unit        # Unit tests with vitest-axe
nx run ts-web-ui:test:quick       # Unit + static coverage (Unit lines >=99%)
```

### Coverage Exclusions

The unit run measures every file under `src/**/*.{ts,tsx}` except these two categories, kept in `vitest.config.ts`:

- `src/**/*.stories.{ts,tsx}` (category N): Storybook stories, non-production code.
- `src/types/**` (category N): `vitest-axe.d.ts`, a type declaration for test-support matchers.

## Storybook

The Vercel build uses `scripts/vercel-toolchain.sh` to install the pinned tools and build Storybook.

```bash
./hippo run --class service --resource-tier standard --disk-path . -- pnpm exec nx run ts-web-ui:storybook:dev
./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run ts-web-ui:storybook:build
```

## Visual Regression

Playwright-based screenshot tests compare components against committed baselines.

```bash
./hippo run --class ephemeral --resource-tier standard --disk-path . -- pnpm exec nx run ts-web-ui:test:integration
./hippo run --class transactional --resource-tier standard --disk-path . -- pnpm exec nx run ts-web-ui:test:integration -- --update-snapshots
```

**When to update baselines**: After intentional visual changes to components (new variants, color
changes, layout adjustments). Review the `git diff` on `.png` files before committing.

**Baselines location**: `libs/ts-web-ui/tests/integration/screenshots/`

## Conventions

All components follow the patterns in [Component Patterns Convention](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/frontend/component-patterns.md):

- `React.ComponentProps<"element">` (not forwardRef)
- `radix-ui` unified imports (not @radix-ui/\* individual packages)
- `data-slot` attribute on every root element
- `cn()` utility for class merging
- Semantic tokens only (no hardcoded colors)

## BDD and Testing

The canonical corpus is `specs/libs/ts-web-ui/behaviours/`. `test:unit` runs component adapters in
process, while `test:e2e` drives Chromium against Storybook as the library's genuine public browser
boundary. `test:behaviour:coverage` validates both adapters statically. Integration is omitted because the
library owns no non-networked local-resource boundary.
