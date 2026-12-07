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

  # The path card's course-count pill keeps the card's side rhythm on both sides, like the title and description above
  # it, so its wash never touches the card's edge on a narrow phone (UWT-04).
  # Behaviour: AYB-120
  @real-corpus
  Scenario: Each landing path pill keeps the card's side rhythm
    Given the corpus has sections and the manifests define paths
    When a reader requests a locale landing page
    Then each landing path pill keeps the card's side rhythm

  # Each Explore card sets its description directly under its title, from the top of the card, as the old section card
  # does. A one-line description therefore sits level with a two-line one (P8T-23, DWT-011).
  # Behaviour: AYB-113
  @real-corpus
  Scenario: Each Explore card sets its description directly under its title
    Given the corpus has sections and the manifests define paths
    When a reader requests a locale landing page
    Then each Explore card sets its description directly under its title

  # A landing path card takes the accent fill and the medium shadow on hover, and an Explore card takes the accent fill on
  # hover with no shadow, as the old cards do (P8T-23, DWT-010).
  # Behaviour: AYB-112
  @real-corpus
  Scenario: The landing cards take the accent fill on hover, and a path card also takes the medium shadow
    Given the corpus has sections and the manifests define paths
    When a reader requests a locale landing page
    Then each landing path card takes the accent fill and the medium shadow on hover
    And each Explore card takes the accent fill on hover without a shadow
