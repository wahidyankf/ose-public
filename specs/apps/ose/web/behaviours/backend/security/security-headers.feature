Feature: Security Headers
  As a site owner
  I want every response to carry the same security headers
  So that browsers apply one policy to pages, feeds, assets, and error pages

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-014
  Scenario: Pages carry the security headers
    When a visitor requests the path "/about"
    Then the path response carries the security headers

  # Behaviour: OSE-WEB-014
  Scenario: Feed, sitemap, robots, and health responses carry the security headers
    When a visitor requests the path "/feed.xml"
    Then the path response carries the security headers
    When a visitor requests the path "/sitemap.xml"
    Then the path response carries the security headers
    When a visitor requests the path "/robots.txt"
    Then the path response carries the security headers
    When a visitor requests the path "/health"
    Then the path response carries the security headers

  # Behaviour: OSE-WEB-014
  Scenario: Unknown URLs carry the security headers
    When a visitor requests the path "/no-such-page"
    Then the path response carries the security headers

  # Behaviour: OSE-WEB-014
  Scenario: Static assets carry the security headers
    When a visitor requests the path "/js/mermaid.min.js"
    Then the path response carries the security headers
