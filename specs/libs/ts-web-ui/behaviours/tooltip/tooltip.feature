Feature: Tooltip

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts A tooltip shows on hover and on keyboard focus
  @e2e-exempt
  # Behaviour: WUI-028
  Scenario: A tooltip shows on hover and on keyboard focus
    Given a button labelled "Save" with the tooltip "Save draft"
    When the user hovers the button
    Then the tooltip "Save draft" is shown
    When the user moves the pointer away and focuses the button with the keyboard
    Then the tooltip "Save draft" is shown on keyboard focus
