Feature: AppHeader component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Renders title
  @e2e-exempt
  # Behaviour: WUI-012
  Scenario: Renders title
    When I render an AppHeader with title "Workouts"
    Then the heading "Workouts" should be visible

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts The back button is shown only when onBack is provided
  @e2e-exempt
  # Behaviour: WUI-012
  Scenario Outline: The back button is shown only when onBack is provided
    When I render an AppHeader with title "Details" <setup>
    Then the back button should be <presence>

    Examples:
      | setup                 | presence |
      | and an onBack handler | shown    |
      | without onBack        | absent   |

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Back button click triggers onBack
  @e2e-exempt
  # Behaviour: WUI-012
  Scenario: Back button click triggers onBack
    Given I render an AppHeader with title "Details" and an onBack handler
    When the user clicks the back button
    Then onBack should be called

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Renders subtitle when provided
  @e2e-exempt
  # Behaviour: WUI-012
  Scenario: Renders subtitle when provided
    When I render an AppHeader with title "Workouts" and subtitle "Today"
    Then the text "Today" should be visible
