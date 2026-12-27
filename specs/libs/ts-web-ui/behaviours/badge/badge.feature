Feature: Badge component

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A default badge shows its text on the solid hue colour
  @e2e-exempt
  # Behaviour: WUI-024
  Scenario: A default badge shows its text on the solid hue colour
    When I render a Badge with text "workout"
    Then I see text "workout"
    And the badge has solid background

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts An outline badge shows the honey wash and honey border
  @e2e-exempt
  # Behaviour: WUI-024
  Scenario: An outline badge shows the honey wash and honey border
    When I render a Badge variant "outline" hue "honey"
    Then the badge has honey wash background
    And the badge has honey border

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A secondary badge uses the secondary colour
  @e2e-exempt
  # Behaviour: WUI-024
  Scenario: A secondary badge uses the secondary colour
    When I render a Badge variant "secondary"
    Then the badge has background color from --color-secondary

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts A destructive badge uses the destructive colour
  @e2e-exempt
  # Behaviour: WUI-024
  Scenario: A destructive badge uses the destructive colour
    When I render a Badge variant "destructive"
    Then the badge uses destructive colors

  # Exemption(e2e): a library has no deployed site or served origin of its own; its browser proof runs at the integration level against Storybook; alternative-proof: ts-web-ui:test:integration / tests/integration/steps/web-ui.steps.ts An md badge has 13px text and wider padding than sm
  @e2e-exempt
  # Behaviour: WUI-024
  Scenario: An md badge has 13px text and wider padding than sm
    When I render a Badge with size "md"
    Then the badge has class containing "text-[13px]"
    And the badge has wider padding than an sm badge
