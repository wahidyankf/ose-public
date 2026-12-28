# Behaviours — ts-web-ui

Gherkin feature files for [ts-web-ui](../../../../libs/ts-web-ui/README.md), one folder per component, primitive, or shared
concern.

```
specs/libs/ts-web-ui/behaviours/
├── alert/
├── app-header/
├── badge/
├── button/
├── card/
├── code-block/
├── command/
├── dialog/
├── dropdown-menu/
├── highlight-text/
├── hue-picker/
├── icon/
├── info-tip/
├── input/
├── label/
├── primitives/
├── progress-ring/
├── resizable-panel/
├── scroll-area/
├── scroll-to-top/
├── search-component/
├── separator/
├── sheet/
├── side-nav/
├── stat-card/
├── table/
├── tab-bar/
├── tabs/
├── textarea/
├── theme-toggle/
├── toggle/
├── tooltip/
├── utils/
└── visual/
```

## Consumption

`nx run ts-web-ui:test:unit` binds every scenario here to a unit test under `libs/ts-web-ui/tests/unit/`: a
vitest-cucumber `*.steps.tsx` file, or a hand-written test that cites the scenario in a `// @scenario` comment. `nx
run ts-web-ui:test:integration` binds them to the Playwright BDD steps under
`libs/ts-web-ui/tests/integration/steps/`, which cover the integration level. The library has no e2e level, so each
scenario carries `@e2e-exempt`, and its reason names the integration test that proves it. A scenario tagged
`@integration-exempt` or `@e2e-exempt` names its reach reason and the test that proves it instead.
