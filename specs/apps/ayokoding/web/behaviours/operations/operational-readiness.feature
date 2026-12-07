Feature: Operational readiness

  As the release controller
  I want machine-readable liveness and readiness endpoints
  So that the deploy slots gate traffic on real readiness instead of a content page

  Background:
    Given the app is running

  Scenario: Liveness answers while the app serves
    When a visitor requests "/healthz"
    Then the response status is 200
    And the response body is "ok"

  Scenario: Readiness answers when the content is loaded
    When a visitor requests "/readyz"
    Then the response status is 200
    And the response body is "ok"
