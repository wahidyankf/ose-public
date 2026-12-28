Feature: Scroll area

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts A scroll area scrolls overflowing content
  @e2e-exempt
  # Behaviour: WUI-029
  Scenario: A scroll area scrolls overflowing content
    Given a scroll area 100 pixels tall holding 400 pixels of content
    When the user scrolls the area down by 150 pixels
    Then the scroll area is scrolled to 150 pixels
