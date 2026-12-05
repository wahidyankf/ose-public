Feature: Accessibility Compliance

  As a user with disabilities
  I want the application to meet WCAG AA standards
  So that I can use OrganicLever with assistive technologies

  Background:
    Given the app is running

  # Behaviour: OWW-111
  Scenario: Pages have proper heading hierarchy
    When I navigate to any page
    Then each page should have exactly one h1 element
    And heading levels should not skip (no h1 followed by h3)

  # Behaviour: OWW-111
  Scenario: Color contrast meets WCAG AA requirements
    When I navigate to any page
    Then all text should meet WCAG AA contrast ratio (4.5:1 for normal text)
    And all interactive elements should have sufficient contrast

  # Behaviour: OWW-111
  Scenario: Images have text alternatives
    When I navigate to any page
    Then images should have alt attributes
