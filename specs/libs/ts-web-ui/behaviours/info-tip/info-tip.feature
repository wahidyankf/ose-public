Feature: InfoTip component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Trigger button renders
  @e2e-exempt
  # Behaviour: WUI-015
  Scenario: Trigger button renders
    When I render an InfoTip with title "Volume" and text "Adjust the volume"
    Then the trigger button with aria-label "Volume" should be visible

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Click trigger opens Sheet
  @e2e-exempt
  # Behaviour: WUI-015
  Scenario: Click trigger opens Sheet
    Given I render an InfoTip with title "Volume" and text "Adjust the volume"
    When the user clicks the trigger button
    Then the Sheet with title "Volume" should be visible

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Sheet close button closes Sheet
  @e2e-exempt
  # Behaviour: WUI-015
  Scenario: Sheet close button closes Sheet
    Given I render an InfoTip with title "Volume" and text "Adjust the volume"
    When the user clicks the trigger button
    And the user clicks the close button
    Then the Sheet should not be visible
