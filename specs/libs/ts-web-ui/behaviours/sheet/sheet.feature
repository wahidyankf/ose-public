Feature: Sheet component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Title renders
  @e2e-exempt
  # Behaviour: WUI-011
  Scenario: Title renders
    When I render a Sheet with title "Settings"
    Then the heading "Settings" should be visible

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Close button closes sheet
  @e2e-exempt
  # Behaviour: WUI-011
  Scenario: Close button closes sheet
    Given I render a Sheet with title "Settings" and an onClose handler
    When the user clicks the close button
    Then onClose should be called

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Has accessible title
  @e2e-exempt
  # Behaviour: WUI-011
  Scenario: Has accessible title
    When I render a Sheet with title "My Sheet"
    Then the dialog should have accessible label "My Sheet"

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Pressing Escape or clicking the overlay closes the sheet
  @e2e-exempt
  # Behaviour: WUI-047
  Scenario Outline: Pressing Escape or clicking the overlay closes the sheet
    Given I render a Sheet with title "Settings" and an onClose handler
    When the user <action>
    Then onClose should be called

    Examples:
      | action             |
      | presses Escape     |
      | clicks the overlay |
