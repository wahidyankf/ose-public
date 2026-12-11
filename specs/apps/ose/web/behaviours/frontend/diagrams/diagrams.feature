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
