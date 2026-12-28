Feature: Operational readiness

  As the release controller
  I want machine-readable liveness and readiness endpoints
  So that the deploy slots gate traffic on real readiness instead of a content page

  The readiness route answers 503 while the content catalog is not loaded and from the moment a shutdown starts. A
  request that is already in progress when a shutdown starts completes before the process exits. The /_release probe is
  answered by the Caddy edge in front of the application, not by the application, so no scenario in this file covers it.

  Background:
    Given the app is running

  @local-probe
  Scenario: Liveness answers while the app serves
    When a visitor requests "/healthz"
    Then the response status is 200
    And the response body is "ok"

  @local-probe
  Scenario: Readiness answers when the content is loaded
    When a visitor requests "/readyz"
    Then the response status is 200
    And the response body is "ok"

  # Exemption(e2e): the binary loads its content before it listens, so no public HTTP request reaches a server whose catalog is still loading; alternative-proof: ayokoding-www:test:integration / tests/integration/readiness_loading_test.go TestReadinessAnswers503WhileTheContentCatalogIsLoading
  @e2e-exempt
  Scenario: The readiness route answers 503 while the content catalog is loading
    Given the content catalog is still loading
    When a visitor requests "/readyz"
    Then the response status is 503
    And the response body is "not ready"

  Scenario: The readiness route answers 503 from the moment shutdown starts
    Given the app is running
    When SIGTERM arrives
    Then a visitor requesting "/readyz" does not receive status 200

  Scenario: A request in progress when SIGTERM arrives completes before the process exits
    Given the app is running
    And a visitor has begun a request for a large asset that is still in progress
    When SIGTERM arrives
    And the visitor finishes the request
    Then the response status is 200
    And the app exits with status 0 within 25 seconds

  Scenario: The process exits with status 0 within the 25-second shutdown budget
    When SIGTERM arrives
    Then the app exits with status 0 within 25 seconds

  @local-probe
  Scenario: The liveness and readiness routes carry the headers too and expose no extra information
    When a visitor requests "/healthz"
    Then the response carries the DR-48 security headers
    And the response names no server software
    When a visitor requests "/readyz"
    Then the response carries the DR-48 security headers
    And the response names no server software
