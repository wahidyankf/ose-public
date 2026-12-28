Feature: TabBar component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Renders tabs
  @e2e-exempt
  # Behaviour: WUI-017
  Scenario: Renders tabs
    When I render a TabBar with tabs "Home,History,Settings" and current "Home"
    Then the tab bar should show 3 tabs

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Click triggers onChange
  @e2e-exempt
  # Behaviour: WUI-017
  Scenario: Click triggers onChange
    Given I render a TabBar with tabs "Home,History,Settings" and current "Home"
    When the user clicks the "History" tab
    Then onChange should be called with "history"

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Each tab reports whether it is the selected tab
  @e2e-exempt
  # Behaviour: WUI-017
  Scenario Outline: Each tab reports whether it is the selected tab
    When I render a TabBar with tabs "Home,History,Settings" and current "home"
    Then the "<tab>" tab should have aria-selected "<selected>"

    Examples:
      | tab     | selected |
      | Home    | true     |
      | History | false    |
