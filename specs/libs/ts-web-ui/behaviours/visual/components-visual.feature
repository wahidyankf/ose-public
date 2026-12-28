Feature: Component visual baselines

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/components-visual.steps.ts Alert, Button, Card, Dialog, Input, and Label match their visual baselines
  @e2e-exempt
  # Behaviour: WUI-052
  Scenario: Alert, Button, Card, Dialog, Input, and Label match their visual baselines
    When the Alert, Button, Card, Dialog, Input, and Label are each rendered in their base state
    Then the six base component screenshots match their committed visual baselines
