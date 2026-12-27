Feature: HuePicker component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Renders 6 swatches
  @e2e-exempt
  # Behaviour: WUI-013
  Scenario: Renders 6 swatches
    When I render a HuePicker with value "teal"
    Then the component should have 6 swatch buttons

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Click calls onChange
  @e2e-exempt
  # Behaviour: WUI-013
  Scenario: Click calls onChange
    Given I render a HuePicker with value "teal"
    When the user clicks the "sage" swatch
    Then onChange should be called with "sage"

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts aria-pressed reflects selection
  @e2e-exempt
  # Behaviour: WUI-013
  Scenario: aria-pressed reflects selection
    When I render a HuePicker with value "teal"
    Then the "teal" swatch should have aria-pressed "true"
    And the "sage" swatch should have aria-pressed "false"

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts HUES lists the six hues terracotta, honey, sage, teal, sky, plum in that order
  @e2e-exempt
  # Behaviour: WUI-014
  Scenario: HUES lists the six hues terracotta, honey, sage, teal, sky, plum in that order
    When I read the HUES list
    Then the list should be "terracotta, honey, sage, teal, sky, plum"
