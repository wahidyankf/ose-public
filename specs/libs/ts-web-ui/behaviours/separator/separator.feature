Feature: Separator

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui-components.steps.ts A separator renders horizontal or vertical and decorative by default
  @e2e-exempt
  # Behaviour: WUI-030
  Scenario Outline: A separator renders horizontal or vertical and decorative by default
    Given a separator with orientation "<orientation>" and decorative "<decorative>"
    Then the separator has the orientation "<orientation>"
    And the separator has the role "<role>"

    Examples:
      | orientation | decorative | role      |
      | horizontal  | true       | none      |
      | vertical    | true       | none      |
      | horizontal  | false      | separator |
