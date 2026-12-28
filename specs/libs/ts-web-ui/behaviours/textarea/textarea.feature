Feature: Textarea component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Renders with placeholder
  @e2e-exempt
  # Behaviour: WUI-023
  Scenario: Renders with placeholder
    When I render a Textarea with placeholder "Write here…"
    Then I see the textarea element
    And the placeholder text is "Write here…"

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Accepts input
  @e2e-exempt
  # Behaviour: WUI-023
  Scenario: Accepts input
    Given I render a controlled Textarea
    When I type "hello"
    Then the textarea value is "hello"

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Disabled state
  @e2e-exempt
  # Behaviour: WUI-023
  Scenario: Disabled state
    When I render a Textarea with disabled prop
    Then the textarea is not interactive

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Focus ring visible on keyboard focus
  @e2e-exempt
  # Behaviour: WUI-023
  Scenario: Focus ring visible on keyboard focus
    Given I render a Textarea
    When I focus the textarea via keyboard
    Then a focus ring is visible
