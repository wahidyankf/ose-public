Feature: Highlight text

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts Every case-insensitive match is marked
  @e2e-exempt
  # Behaviour: WUI-019
  Scenario: Every case-insensitive match is marked
    Given the text "Salt and salt, not pepper" is highlighted for the search "salt"
    Then the marked parts are "Salt" and "salt"
