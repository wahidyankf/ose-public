Feature: StatCard component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Renders label and value
  @e2e-exempt
  # Behaviour: WUI-016
  Scenario: Renders label and value
    When I render a StatCard with label "Steps" value "12500" unit "steps" hue "teal" icon "trend"
    Then the text "Steps" should be visible
    And the text "12500" should be visible
    And the text "steps" should be visible

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A stat card shows an info tip only when it has info
  @e2e-exempt
  # Behaviour: WUI-016
  Scenario Outline: A stat card shows an info tip only when it has info
    When I render a StatCard with label "Steps" value "12500" unit "steps" hue "teal" icon "trend" <info>
    Then the InfoTip trigger should be <presence>

    Examples:
      | info                        | presence |
      | and info "Daily step count" | visible  |
      | without info                | absent   |
