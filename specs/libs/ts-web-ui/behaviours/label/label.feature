Feature: Label component

  As a developer using the ts-web-ui design system
  I want the Label component to render correctly and associate with form controls
  So that I can build accessible form fields

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A label shows its text
  @e2e-exempt
  # Behaviour: WUI-006
  Scenario: A label shows its text
    When the Label is rendered with text "Email"
    Then the label element with text "Email" should be present

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A label names its form control and focuses it when clicked
  @e2e-exempt
  # Behaviour: WUI-006
  Scenario: A label names its form control and focuses it when clicked
    When the Label is rendered with text "Email" associated to input "email-input"
    Then clicking the label focuses its input and names it
    And the label and input association should have no accessibility violations
