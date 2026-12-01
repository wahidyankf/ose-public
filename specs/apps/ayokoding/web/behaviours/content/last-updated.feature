Feature: Last-updated date in the reader's time zone

  As a reader of a dated lesson or section
  I want the last-updated date to show the calendar day where I am reading
  So that a page published late on one UTC day does not show the day before

  Background:
    Given the app is running

  # Behaviour: AYB-062
  Scenario Outline: A dated <page> carries its UTC instant and shows the UTC date as text
    Given a published <page> has a publication instant near midnight UTC
    When the reader opens the dated <page> with its browser scripts unavailable
    Then the last-updated time element carries that instant in RFC 3339 UTC
    And the visible last-updated date is the UTC calendar date

    Examples:
      | page    |
      | lesson  |
      | section |

  # Behaviour: AYB-063
  # Exemption(integration): the reader's browser time zone exists only in the browser, which the integration driver does not run; alternative-proof: the browser scenarios in ayokoding-web-fe-e2e (last-updated.steps.ts)
  @integration-exempt
  Scenario Outline: A dated <page> shows the calendar date of the reader's own time zone
    Given a published <page> has a publication instant near midnight UTC
    And the reader's browser time zone has a different calendar date from that instant's UTC date
    When the reader opens the dated <page>
    Then the visible last-updated date is the calendar date in the reader's browser time zone

    Examples:
      | page    |
      | lesson  |
      | section |

  # Behaviour: AYB-064
  # Exemption(integration): the no-JavaScript fallback is a property of the browser's script run, which the integration driver does not run; alternative-proof: the browser scenarios in ayokoding-web-fe-e2e (last-updated.steps.ts)
  @integration-exempt
  Scenario Outline: A dated <page> shows the UTC calendar date to a reader without JavaScript
    Given a published <page> has a publication instant near midnight UTC
    And the reader's browser runs no JavaScript
    When the reader opens the dated <page>
    Then the visible last-updated date is the UTC calendar date

    Examples:
      | page    |
      | lesson  |
      | section |
