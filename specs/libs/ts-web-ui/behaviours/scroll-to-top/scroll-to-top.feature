Feature: Scroll to top button

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts The button appears past the threshold and scrolls the page to the top
  @e2e-exempt
  # Behaviour: WUI-020
  Scenario: The button appears past the threshold and scrolls the page to the top
    Given the page is scrolled to 100 pixels with a threshold of 300 pixels
    Then the scroll to top button is hidden
    When the user scrolls the page to 400 pixels
    Then the scroll to top button is shown
    When the user clicks the scroll to top button
    Then the page is scrolled to 0 pixels
