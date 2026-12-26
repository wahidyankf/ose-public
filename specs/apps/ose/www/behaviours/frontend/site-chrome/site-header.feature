Feature: Site Header
  As a visitor on a phone
  I want every header control to stay on screen
  So that I can reach the site sections and search without scrolling sideways

  Background:
    Given the app is running

  # Behaviour: OSE-WEB-022
  Scenario: Every header link is visible on a phone-width screen
    Given the visitor's screen is 375 pixels wide
    When a visitor opens the home page
    Then every header link is visible within the screen width

  # Behaviour: OSE-WEB-022
  Scenario: The search button and theme toggle stay on screen on a phone-width screen
    Given the visitor's screen is 375 pixels wide
    When a visitor opens the home page
    Then the header search button is visible within the screen width
    And the header theme toggle is visible within the screen width
