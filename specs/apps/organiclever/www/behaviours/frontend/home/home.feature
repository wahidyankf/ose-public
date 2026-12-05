Feature: OrganicLever coming-soon page

  The public site (organiclever-www) renders a minimal static coming-soon
  placeholder at the domain root while the OrganicLever product is paused.
  The page has no forms and makes no backend calls.

  # Behaviour: OWW-101
  Scenario: Coming-soon headline visible
    When I navigate to the coming-soon page
    Then I see text "OrganicLever is coming soon."

  # Behaviour: OWW-102
  Scenario: Coming-soon page explains the product is paused
    When I navigate to the coming-soon page
    Then I see text "The OrganicLever product is paused for now"

  # Behaviour: OWW-103
  Scenario: Coming-soon page has no forms
    When I navigate to the coming-soon page
    Then the page has no forms
