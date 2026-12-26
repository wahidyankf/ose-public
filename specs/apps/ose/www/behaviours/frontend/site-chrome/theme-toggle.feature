Feature: Theme Toggle
  As a site visitor
  I want to choose a light, dark, or system colour theme
  So that the site is comfortable to read, and my choice is kept on this device

  Background:
    Given the app is running

  # Behaviour: OSE-WEB-021
  Scenario: The header offers a theme toggle
    When a visitor opens the home page
    Then the header contains a "Toggle theme" button

  # Behaviour: OSE-WEB-021
  Scenario: A visitor without a saved choice follows the system colour scheme
    Given the system colour scheme is "dark"
    When a visitor opens the home page
    Then the page uses the "dark" theme

  # Behaviour: OSE-WEB-021
  Scenario: A chosen dark theme persists across reload
    When a visitor opens the home page
    And the visitor chooses the "dark" theme with the theme toggle
    And the visitor reloads the page
    Then the page uses the "dark" theme

  # Behaviour: OSE-WEB-021
  Scenario: A chosen light theme overrides a dark system colour scheme and persists across reload
    Given the system colour scheme is "dark"
    When a visitor opens the home page
    And the visitor chooses the "light" theme with the theme toggle
    And the visitor reloads the page
    Then the page uses the "light" theme
