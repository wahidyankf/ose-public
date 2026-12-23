Feature: Diagrams
  As a site visitor
  I want the diagrams in the pages to render as pictures
  So that I can read the architecture without the diagram source

  Background:
    Given the app is running

  # Behaviour: OSE-WEB-019
  Scenario: Mermaid diagrams render as pictures on the About page
    When a visitor opens the About page
    Then the page shows a rendered diagram
    And the page reports no content security policy violation

  # Behaviour: OSE-WEB-019
  Scenario: A diagram rendering failure is reported
    When a visitor opens the About page with a failing diagram renderer
    Then the page reports the diagram rendering failure without an uncaught error

  # Behaviour: OSE-WEB-019
  Scenario: A missing diagram renderer leaves the page usable
    When a visitor opens the About page without a diagram renderer
    Then the page remains usable without a diagram error

  # Behaviour: OSE-WEB-019
  Scenario: A page without diagrams remains usable
    When a visitor opens the home page without diagrams
    Then the page remains usable without a diagram error
