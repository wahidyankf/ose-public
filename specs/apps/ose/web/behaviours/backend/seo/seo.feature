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

  # Behaviour: OSE-WEB-006
  Scenario: Each page title ends with the site name
    When a visitor requests the path "/"
    Then the path response has the title "OSE Platform"
    When a visitor requests the path "/about"
    Then the path response has the title "About OSE Platform | OSE Platform"
    When a visitor requests the path "/updates"
    Then the path response has the title "Updates | OSE Platform"
    When a visitor requests the path "/updates/2026-02-06-phase-2"
    Then the path response has the title "Phase 2 End | OSE Platform"

  # Behaviour: OSE-WEB-006
  Scenario: The home page meta description describes the platform
    When a visitor requests the path "/"
    Then the path response has the meta description "Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets."

  # Behaviour: OSE-WEB-006
  Scenario: The about page meta description comes from its summary
    When a visitor requests the path "/about"
    Then the path response has the meta description "Learn about the Open Sharia Enterprise Platform - an open-source (MIT) Sharia-compliant enterprise solutions platform"

  # Behaviour: OSE-WEB-006
  Scenario: The updates listing has its own meta description
    When a visitor requests the path "/updates"
    Then the path response has the meta description "Weekly and monthly updates on OSE Platform development"

  # Behaviour: OSE-WEB-006
  Scenario: An update page meta description comes from its summary
    When a visitor requests the path "/updates/2026-02-06-phase-2"
    Then the path response has the meta description "Phase two closes with the enterprise search milestone."

  # Behaviour: OSE-WEB-006
  Scenario: A page without its own description uses the site description
    When a visitor requests the path "/search"
    Then the path response has the meta description "Open-source platform for Sharia-compliant enterprise solutions. Starting with Indonesian regulations, expanding to ERP, fintech, and global markets."
