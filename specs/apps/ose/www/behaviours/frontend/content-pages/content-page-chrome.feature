Feature: Content Page Chrome
  As a reader of the About page or an update
  I want breadcrumbs, reading time, tags, a table of contents, and neighbouring updates
  So that I can find my way around and judge a page before reading it

  Background:
    Given the app is running

  # Behaviour: OSE-WEB-020
  Scenario: The about page shows a breadcrumb that starts at Home
    When a visitor opens the About page
    Then the breadcrumb of the page reads "Home"

  # Behaviour: OSE-WEB-020
  Scenario: An update page shows a breadcrumb through Updates
    When a visitor opens the update "2026-02-08-phase-0"
    Then the breadcrumb of the page reads "Home > Updates"

  # Behaviour: OSE-WEB-020
  Scenario: Pages show a reading time in whole minutes
    When a visitor opens the About page
    Then the page shows the reading time "1 min read"

  # Behaviour: OSE-WEB-020
  Scenario: An update page shows its date in long form
    When a visitor opens the update "2026-02-08-phase-0"
    Then the page shows the date "February 8, 2026"

  # Behaviour: OSE-WEB-020
  Scenario: An update page shows its tags as badges
    When a visitor opens the update "2026-02-08-phase-0"
    Then the page shows the tags "phase" and "compliance"

  # Behaviour: OSE-WEB-020
  Scenario: An update page links to the previous and next updates
    When a visitor opens the update "2026-02-06-phase-2"
    Then the page links to the previous update "Phase 1 End"
    And the page links to the next update "Phase 0 End"

  # Behaviour: OSE-WEB-020
  Scenario: The updates listing is titled Project Updates with an introduction
    When a visitor opens the Updates page
    Then the page has the heading text "Project Updates"
    And the page shows the introduction "Stay informed about the latest developments in the Open Sharia Enterprise Platform."

  # Behaviour: OSE-WEB-020
  Scenario: The table of contents lists the second to fourth level headings
    When a visitor opens the About page
    Then the table of contents lists the heading "Mission"
    And the table of contents lists the heading "Principles"
    And the table of contents does not list the heading "About OSE Platform"

  # Behaviour: OSE-WEB-020
  Scenario: Every table of contents link points to a heading anchor on the page
    When a visitor opens the About page
    Then every table of contents link points to a heading anchor on the page

  # Behaviour: OSE-WEB-020
  Scenario: A page without second to fourth level headings has no table of contents
    When a visitor opens the update "2026-02-08-phase-0"
    Then the page has no table of contents
