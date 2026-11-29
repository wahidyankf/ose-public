Feature: Locale landing page

  As a reader arriving at a locale
  I want the landing page to show what the site holds
  So that I can choose a section or a learning path

  Background:
    Given the app is running

  @real-corpus
  Scenario: The locale landing page lists the sections and paths that exist
    Given the corpus has sections and the manifests define paths
    When a reader requests a locale landing page
    Then the page shows a card for each top-level section and for each landing path
    And no card names an item that the corpus or manifests do not contain
