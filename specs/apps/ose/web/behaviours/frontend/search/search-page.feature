Feature: Search Page
  As a site visitor
  I want to search content from a search page
  So that I can quickly find relevant pages and updates

  Background:
    Given the app is running

  # Behaviour: OSE-WEB-010
  Scenario: The search page returns matching results
    Given the search index contains pages about "enterprise" and "compliance"
    When a visitor searches for "enterprise"
    Then the results contain pages matching "enterprise"
    And each result contains a title, slug, and excerpt

  # Behaviour: OSE-WEB-010
  Scenario: The search page shows no results for unknown terms
    Given the search index contains pages about "enterprise" and "compliance"
    When a visitor searches for "nonexistent-term-xyz"
    Then the results are empty
