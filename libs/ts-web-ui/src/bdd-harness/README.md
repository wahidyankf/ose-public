# BDD Harness

Storybook verification surface that the ts-web-ui browser suite drives. `bdd-harness.tsx` reads the `case`
URL parameter and renders the matching case from `cases.tsx`. The shared state lives in `harness-state.ts`,
and the URL helpers and label fixtures live in `harness-helpers.ts`. `event-probe.tsx`, `dropdown-options.tsx`,
and `search-harness.tsx` hold the three harness components that need their own state.
