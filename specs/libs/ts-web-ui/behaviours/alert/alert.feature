Feature: Alert component

  As a developer using the ts-web-ui design system
  I want the Alert component to render correctly with title, description, and variants
  So that I can display accessible status messages and warnings

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Renders default alert with title and description
  @e2e-exempt
  # Behaviour: WUI-003
  Scenario: Renders default alert with title and description
    When the Alert is rendered with title "Warning" and description "Something happened"
    Then an element with role "alert" should be present
    And the alert title "Warning" should be present
    And the alert description "Something happened" should be present

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A destructive alert shows its content in the destructive colour
  @e2e-exempt
  # Behaviour: WUI-003
  Scenario: A destructive alert shows its content in the destructive colour
    When the Alert is rendered with variant "destructive" and content "Error"
    Then the alert text should be drawn in the destructive colour

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Has no accessibility violations
  @e2e-exempt
  # Behaviour: WUI-003
  Scenario: Has no accessibility violations
    When the Alert is rendered with title "Warning" and description "Something happened"
    Then the alert should have no accessibility violations

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Each alert variant is marked with its name
  @e2e-exempt
  # Behaviour: WUI-003
  Scenario Outline: Each alert variant is marked with its name
    When I render an Alert with variant "<variant>"
    Then the alert should have data-variant "<variant>"

    Examples:
      | variant     |
      | success     |
      | warning     |
      | info        |
      | destructive |

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts AlertTitle and AlertDescription are announced with the alert
  @e2e-exempt
  # Behaviour: WUI-040
  Scenario: AlertTitle and AlertDescription are announced with the alert
    When the Alert is rendered with title "Warning" and description "Something happened"
    Then the alert should announce its title and description
