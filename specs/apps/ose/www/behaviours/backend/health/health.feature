Feature: Health Check
  As an operations engineer
  I want to monitor the health of the ose-www server
  So that I can detect service outages quickly

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-007
  Scenario: Health endpoint returns ok status
    When the health endpoint is called
    Then the response contains status "ok"

  # Behaviour: OSE-WEB-016
  Scenario: Readiness answers ready once the about page and an update are loaded
    When a visitor requests the path "/readyz"
    Then the path response status is 200
    And the path response body contains "ready"

  # Exemption(e2e): the public HTTP boundary cannot unload content, and the e2e homes boot only over a populated content directory; alternative-proof: ose-www:test:integration / Readiness answers unavailable while no content is loaded
  @e2e-exempt
  # Behaviour: OSE-WEB-016
  Scenario: Readiness answers unavailable while no content is loaded
    Given no content has been loaded
    When a visitor requests the path "/readyz"
    Then the path response status is 503
    And the path response body contains "unavailable"
