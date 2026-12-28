Feature: Card component

  As a developer using the ts-web-ui design system
  I want the Card component to render correctly with all sub-components
  So that I can build consistent content containers

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A card shows its title, description, content, and footer
  @e2e-exempt
  # Behaviour: WUI-005
  Scenario: A card shows its title, description, content, and footer
    When the Card is rendered with title "Card Title", description "Card description text", content "Card content here", and footer "Card footer here"
    Then the card shows its title, description, content, and footer in that order

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Has no accessibility violations
  @e2e-exempt
  # Behaviour: WUI-005
  Scenario: Has no accessibility violations
    When the Card is rendered with title "Card Title", description "Card description text", content "Card content here", and footer "Card footer here"
    Then the card should have no accessibility violations
