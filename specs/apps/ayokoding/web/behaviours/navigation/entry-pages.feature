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

  # Each path card's course count is a badge tinted in the path's tier colour and set in uppercase, as the old card's badge
  # is (P8T-18, DWT-005).
  # Behaviour: AYB-094
  @real-corpus
  Scenario: Each landing path card shows its course count as a tinted uppercase badge
    Given the corpus has sections and the manifests define paths
    When a reader requests a locale landing page
    Then each landing path card shows its course count as a tinted uppercase badge
