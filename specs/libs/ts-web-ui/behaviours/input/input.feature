Feature: Input component

  As a developer using the ts-web-ui design system
  I want the Input component to render correctly with all native input behaviours
  So that I can build accessible and functional form fields

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts An input is a focusable textbox
  @e2e-exempt
  # Behaviour: WUI-004
  Scenario: An input is a focusable textbox
    When the Input is rendered with aria-label "test input"
    Then a focusable textbox element should be present

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Supports disabled state
  @e2e-exempt
  # Behaviour: WUI-004
  Scenario: Supports disabled state
    When the Input is rendered as disabled with aria-label "disabled input"
    Then the textbox element should have the disabled attribute

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts An input is at least 44 pixels tall (touch target)
  @e2e-exempt
  # Behaviour: WUI-004
  Scenario: An input is at least 44 pixels tall (touch target)
    When I render an Input
    Then the input should be at least 44 pixels tall

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Has no accessibility violations
  @e2e-exempt
  # Behaviour: WUI-004
  Scenario: Has no accessibility violations
    When the Input is rendered with a label "Email" associated via htmlFor
    Then the input should have no accessibility violations

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts An input with aria-invalid shows its invalid state
  @e2e-exempt
  # Behaviour: WUI-041
  Scenario: An input with aria-invalid shows its invalid state
    When I render an Input with aria-invalid set
    Then the input should be marked invalid

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Typing in an input reports each change to onChange
  @e2e-exempt
  # Behaviour: WUI-042
  Scenario: Typing in an input reports each change to onChange
    Given I render an Input with an onChange handler
    When the user types "ab"
    Then onChange should be called once per keystroke with the value so far
