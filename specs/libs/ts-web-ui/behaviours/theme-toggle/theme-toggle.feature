Feature: Theme toggle

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts The toggle switches the theme, relabels itself, and remembers the choice
  @e2e-exempt
  # Behaviour: WUI-022
  Scenario: The toggle switches the theme, relabels itself, and remembers the choice
    Given the theme is "light"
    When the user clicks the theme toggle
    Then the page theme is "dark" and the toggle is labelled "Switch to light theme"
    And the stored theme is "dark"
