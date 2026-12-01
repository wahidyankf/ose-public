Feature: Last-updated date in the reader's time zone

  As a reader of a dated lesson or section
  I want the last-updated date to show the calendar day where I am reading
  So that a page dated on one UTC day does not show a neighbouring day to readers in other time zones

  Background:
    Given the app is running

  # Behaviour: AYB-062
  Scenario Outline: A dated <page> carries its UTC instant, and a reader without JavaScript sees the UTC date
    Given a published <page> has a publication instant
    When the reader opens the dated <page> with its browser scripts unavailable
    Then the last-updated time element carries that instant in RFC 3339 UTC
    And the visible last-updated date is the UTC calendar date

    Examples:
      | page    |
      | lesson  |
      | section |

  # Behaviour: AYB-063
  Scenario Outline: A dated <page> shows the calendar date of the reader's own time zone
    Given a published <page> has a publication instant
    And the reader's browser time zone has a different calendar date from that instant's UTC date
    When the reader opens the dated <page>
    Then the visible last-updated date is the calendar date in the reader's browser time zone

    Examples:
      | page    |
      | lesson  |
      | section |
