Feature: Search
  As a site visitor
  I want to search across all platform content over GraphQL
  So that I can quickly find relevant pages and updates

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-004
  @graphql
  Scenario: Search returns matching results
    Given the search index contains pages about "enterprise" and "compliance"
    When a search query "enterprise" is executed
    Then the results contain pages matching "enterprise"
    And each result contains a title, slug, and excerpt

  # Behaviour: OSE-WEB-004
  @graphql
  Scenario: Search with no matches returns empty results
    Given the search index contains pages about "enterprise" and "compliance"
    When a search query "nonexistent-term-xyz" is executed
    Then the results are empty

  # Behaviour: OSE-WEB-004
  @graphql
  Scenario: Search results respect the limit parameter
    Given the search index contains 5 pages matching "phase"
    When a search query "phase" is executed with limit 2
    Then at most 2 results are returned

  # Behaviour: OSE-WEB-024
  @graphql
  Scenario: The search endpoint returns a title, slug, excerpt, and href for each match
    Given the search index contains pages about "enterprise" and "compliance"
    When the search endpoint is queried for "enterprise"
    Then the results contain pages matching "enterprise"
    And each result contains a title, slug, excerpt, and href

  # Behaviour: OSE-WEB-024
  Scenario: The search endpoint answers an empty list for a blank query
    When the search endpoint is queried for ""
    Then the results are empty
