Feature: Tabs

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts Activating a tab shows its panel and hides the others
  @e2e-exempt
  # Behaviour: WUI-027
  Scenario: Activating a tab shows its panel and hides the others
    Given tabs "Overview" and "Details" with the "Overview" panel showing
    When the user activates the "Details" tab
    Then the "Details" panel is shown
    And the "Overview" panel is hidden
