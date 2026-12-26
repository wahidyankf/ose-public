Feature: Locale-scoped site search over HTTP

  As a reader looking for a topic
  I want relevant lessons and tools in the current language
  So that I can reach the right material quickly

  Background:
    Given the app is running

  # Behaviour: AYB-023
  Scenario: The search page route returns results for a query without the dialog
    Given matching published content exists in both supported locales
    When a reader opens the search page for the matching term in one locale
    Then the search page lists the matching results for that locale only

  @real-corpus
  Scenario: Search covers the Indonesian trees and stays within the locale
    Given the real corpus publishes pages in both supported locales
    When a reader submits a valid query in one locale
    Then only that locale's published content and tools appear
    And the result contains no source path or progress record
