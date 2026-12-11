Feature: Static Assets
  As a site visitor
  I want the images, favicon, and diagram script that pages reference to be served
  So that update posts render completely and browsers show the site icon

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-013
  Scenario: The week-38 update image is served
    When a visitor requests the path "/images/updates/2026-08-11-week-38-ci-before-after.png"
    Then the path response status is 200
    And the path response content type starts with "image/png"

  # Behaviour: OSE-WEB-013
  Scenario: The favicon is served
    When a visitor requests the path "/favicon.png"
    Then the path response status is 200
    And the path response content type starts with "image/png"

  # Behaviour: OSE-WEB-013
  Scenario: The mermaid script is served from the site origin
    When a visitor requests the path "/js/mermaid.min.js"
    Then the path response status is 200
    And the path response content type starts with "text/javascript"

  # Behaviour: OSE-WEB-013
  Scenario: Static assets carry a cache lifetime
    When a visitor requests the path "/js/mermaid.min.js"
    Then the path response has a max-age of at least 3600 seconds
