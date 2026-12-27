Feature: Icon component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Known icon renders SVG
  @e2e-exempt
  # Behaviour: WUI-008
  Scenario: Known icon renders SVG
    When I render an Icon with name "check"
    Then the SVG element should be present

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Unknown name renders fallback circle
  @e2e-exempt
  # Behaviour: WUI-008
  Scenario: Unknown name renders fallback circle
    When I render an Icon with name "nonexistent-icon"
    Then the SVG should contain a fallback circle

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Decorative icon has aria-hidden
  @e2e-exempt
  # Behaviour: WUI-008
  Scenario: Decorative icon has aria-hidden
    When I render an Icon with name "home" without aria-label
    Then the icon should have aria-hidden set to true

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Icon with aria-label has accessible name
  @e2e-exempt
  # Behaviour: WUI-008
  Scenario: Icon with aria-label has accessible name
    When I render an Icon with name "home" and aria-label "Home"
    Then the icon should have role "img" and aria-label "Home"

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts Every name in IconName draws an icon, not the fallback circle
  @e2e-exempt
  # Behaviour: WUI-037
  Scenario: Every name in IconName draws an icon, not the fallback circle
    When I render an Icon for every name in the IconName set
    Then each name draws its own icon instead of the fallback circle
