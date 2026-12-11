Feature: SEO
  As a search engine
  I want access to accurate SEO artifacts from the platform
  So that all public pages are indexed and crawlable

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-006
  Scenario: Sitemap contains all public pages
    Given the content repository contains public pages
    When the sitemap is generated
    Then the sitemap contains a URL for the landing page
    And the sitemap contains a URL for the about page
    And the sitemap contains URLs for all update pages
    And every sitemap URL is on the canonical host "www.oseplatform.com"

  # Behaviour: OSE-WEB-006
  Scenario: Robots.txt allows all crawlers
    When the robots.txt is generated
    Then it allows all user agents
    And it references the sitemap URL
    And the sitemap URL is on the canonical host "www.oseplatform.com"

  # Behaviour: OSE-WEB-017
  Scenario: The sitemap lists the updates listing page
    Given the content repository contains public pages
    When the sitemap is generated
    Then the sitemap contains a URL for the updates page

  # Behaviour: OSE-WEB-017
  Scenario: Sitemap update entries carry last-modified dates
    Given the content repository contains public pages
    When the sitemap is generated
    Then each sitemap update entry has a last-modified date

  # Behaviour: OSE-WEB-017
  Scenario: Sitemap URLs have no trailing slash
    Given the content repository contains public pages
    When the sitemap is generated
    Then no sitemap URL ends with a slash

  # Behaviour: OSE-WEB-017
  Scenario: The sitemap and robots responses are cacheable
    When a visitor requests the path "/sitemap.xml"
    Then the path response has a max-age of at least 3600 seconds
    When a visitor requests the path "/robots.txt"
    Then the path response has a max-age of at least 3600 seconds
