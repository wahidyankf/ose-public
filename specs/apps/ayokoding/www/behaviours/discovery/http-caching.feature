Feature: Production caching

  As a reader, a crawler, or a caching proxy
  I want every response to carry the cache policy its kind of response needs
  So that unchanged pages revalidate without a body, fingerprinted assets stay cached, and fragments and errors are never stored

  Scenario: A page can be revalidated without a body
    Given a reader holds a page response and its validator
    When the reader requests the same page with that validator
    Then the response is 304 with no body
    And its cache headers equal the original response's

  Scenario Outline: Responses that must not be stored say so
    When a reader requests a <case>
    Then the response carries Cache-Control no-store

    Examples:
      | case            |
      | search fragment |
      | missing page    |

  @fixture @fixture-unavailable
  Scenario: A catalog failure response is not stored
    Given the catalog is unavailable
    When a reader requests a page
    Then the response carries Cache-Control no-store

  Scenario: Two different pages never share a validator
    Given two different pages with the same locale
    When a reader requests each page
    Then the two ETag values differ

  Scenario: Fingerprinted assets are cached for a year
    Given a fingerprinted asset
    When a reader requests it
    Then the response carries Cache-Control public, max-age=31536000, immutable

  Scenario: An asset requested without its fingerprint is revalidated
    Given the same asset requested without its fingerprint
    When a reader requests it
    Then the response carries Cache-Control public, max-age=0, must-revalidate and an ETag

  Scenario: A permanent redirect may be cached briefly
    Given a permanent redirect
    When a reader requests it
    Then the response carries Cache-Control public, max-age=3600

  # Behaviour: DR-48 (Unit A). The one header case the be-e2e home covers.
  # The pinned set: the six headers the old Vercel site served, including X-XSS-Protection.
  @fixture
  Scenario: Pages carry the edge security headers
    Given the app is running
    When a visitor requests "/en"
    Then the response carries the DR-48 security headers

  @fixture
  Scenario: An asset, a missing page and a redirect carry the same security headers
    When a reader requests a fingerprinted asset, a missing page and a permanent redirect
    Then each response carries the DR-48 security headers
