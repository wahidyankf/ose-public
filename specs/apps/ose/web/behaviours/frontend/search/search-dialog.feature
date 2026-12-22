Feature: Search Dialog
  As a site visitor
  I want to open a search dialog from any page
  So that I can jump to a page without leaving the one I am reading

  Background:
    Given the app is running

  # Behaviour: OSE-WEB-023
  Scenario: The header search button opens the search dialog
    When a visitor opens the home page
    And the visitor clicks the header search button
    Then the search dialog is open

  # Behaviour: OSE-WEB-023
  Scenario: The Cmd K shortcut opens the search dialog
    When a visitor opens the home page
    And the visitor presses "ControlOrMeta+k"
    Then the search dialog is open

  # Behaviour: OSE-WEB-023
  Scenario: Escape closes the search dialog
    When a visitor opens the home page
    And the visitor presses "ControlOrMeta+k"
    And the visitor presses "Escape"
    Then the search dialog is closed

  # Behaviour: OSE-WEB-023
  Scenario: Typing in the dialog lists matching pages as links
    When a visitor opens the home page
    And the visitor presses "ControlOrMeta+k"
    And the visitor types "phase 0 end" into the search dialog
    Then the search dialog lists a link to the update "Phase 0 End"

  # Behaviour: OSE-WEB-023
  Scenario: Arrow keys move through the results and Enter opens the chosen page
    When a visitor opens the home page
    And the visitor presses "ControlOrMeta+k"
    And the visitor types "phase 0 end" into the search dialog
    And the visitor presses "ArrowDown"
    And the visitor presses "Enter"
    Then the browser shows the update "Phase 0 End"

  # Behaviour: OSE-WEB-023
  Scenario: The dialog says when nothing matches
    When a visitor opens the home page
    And the visitor presses "ControlOrMeta+k"
    And the visitor types "nonexistent-term-xyz" into the search dialog
    Then the search dialog reports "No results found."

  # Behaviour: OSE-WEB-023
  Scenario: The dialog handles a malformed search response
    When a visitor opens the home page
    And the visitor presses "ControlOrMeta+k"
    And the search API returns a malformed result
    And the visitor submits a search query
    Then the search dialog reports "Search is unavailable. Try the search page."
