Feature: Routing and Canonical URLs
  As a site visitor or crawler
  I want one canonical address per page and a clear answer for unknown pages
  So that every page is indexed once and missing pages still look like the site

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-015
  Scenario: A trailing slash on a page URL redirects to the bare URL
    When a visitor requests the path "/about/" without following redirects
    Then the path response status is 301
    And the path response header "location" is "/about"

  # Behaviour: OSE-WEB-015
  Scenario: A trailing slash on an update URL redirects to the bare URL
    When a visitor requests the path "/updates/2026-02-08-phase-0/" without following redirects
    Then the path response status is 301
    And the path response header "location" is "/updates/2026-02-08-phase-0"

  # Behaviour: OSE-WEB-015
  Scenario: The canonical link names the bare URL of the page
    When a visitor requests the path "/about"
    Then the path response body contains the canonical link "https://www.oseplatform.com/about"

  # Behaviour: OSE-WEB-015
  Scenario: An unknown page renders the message inside the site layout
    When a visitor requests the path "/no-such-page"
    Then the path response status is 404
    And the path response body contains the site navigation
