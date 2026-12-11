Feature: Cost-of-living and savings calculation

  As a reader comparing places to live
  I want the existing cost and income calculations with shareable inputs
  So that I can compare consistent estimates across both implementations

  Background:
    Given the app is running

  # Behaviour: AYB-025
  Scenario: Calculator costs, savings, and minimum qualifying role match the published reference results
    Given the current shared city, role, and foreign-exchange data
    When a reader enters an established calculator vector's inputs
    Then the displayed costs, savings, annual gross, total compensation, percent of net, and minimum qualifying role match that vector
    And TypeScript and Go produce the same accepted results

  # Behaviour: AYB-052
  Scenario: A calculator URL restores all supported input state
    Given a calculator URL encodes supported geography, household, schooling, and income options
    When a reader opens that URL
    Then every supported input reflects the encoded state
    And copying the current URL preserves the inputs for a new visit

  # Behaviour: AYB-052
  Scenario: Invalid calculator input shows a recovered value or a message, never a misleading estimate
    Given a reader provides an invalid or out-of-range calculator input
    When the tool validates that input
    Then it applies the existing input codec's accepted recovery or validation result
    And the tool does not display a misleading finite estimate from invalid arithmetic

  # Behaviour: AYB-052
  Scenario: Changing geography clears a city that no longer applies
    Given a reader has selected a city
    When the reader changes geography so that city is no longer eligible
    Then the selection follows the current tool's fallback behavior
    And the visible results match the resulting geography and city selection

  # A salary too large for a 64-bit integer is shown in full as digits, never as an exponent or a saturated figure
  # (P8T-21, EWT-17). The old page prints the same digits with toLocaleString.
  # Behaviour: AYB-109
  Scenario: A very large gross salary is shown in full as digits
    Given a reader opens the cost-of-living calculator on the Savings tab with a gross salary of 99999999999999999999
    Then the gross monthly salary input shows the digits 100000000000000000000
    And the annual gross line shows 1,200,000,000,000,000,000,000 USD

  Scenario: Currency-converted estimates show the FX snapshot date and each currency's source
    Given the city, salary, and currency datasets have their own source dates
    When either implementation calculates a currency-converted estimate
    Then it uses the shared USD-per-unit rates without refreshing them
    And the independent FX snapshot date and per-currency provenance remain available

  # Behaviour: AYB-064
  Scenario: The savings table can be sorted in either direction
    Given a reader has entered a monthly salary on the savings tab
    When the reader activates the savings sort control
    Then the table lists the cities in the opposite order of essential savings
    And the sort control reports the direction that is showing

  # Behaviour: AYB-065
  Scenario: The minimum-role tab shows the inputs of the chosen baseline
    Given a reader opens the minimum-role tab
    When the reader chooses each baseline in turn
    Then the tab shows the inputs and the hint that belong to that baseline

  # Behaviour: AYB-066
  Scenario: A reader can clear the region filter
    Given a reader has selected a region
    When the reader clears the region filter
    Then the region, country, and city filters return to all choices
    And the results match the unfiltered geography

  # Behaviour: AYB-067
  Scenario: A country that moves the region says so
    Given a reader has not chosen a region
    When the reader selects a country
    Then the tool states that the region changed to match the country

  # P6-Fix-Calc: the school-type and area controls are radio segments as on the old page. The school type is disabled with
  # a hint until the household has a school-age child. The gross salary input belongs to the Savings tab only.
  Scenario: The school-type control is disabled with a hint when the household has no school-age children
    Given a reader opens the cost-of-living calculator with no school-age children
    Then the school-type segmented control is disabled
    And a hint explains that school-age children must be added to choose

  Scenario: The school-type control offers Public and Private once the household has a school-age child
    Given a reader opens the cost-of-living calculator with one school-age child
    Then the school-type segmented control offers the Public and Private options
    And the Public option is selected by default

  # The arrow key continues from the control after its results swap: focus stays on the option the reader moved to (P8T-08).
  Scenario: A segmented control moves its selection with the arrow keys
    Given a reader opens the cost-of-living calculator
    When the reader focuses the City center area option and presses the right arrow key
    Then the Rural area option is selected
    And the Rural area option keeps the keyboard focus
    When the reader presses the left arrow key
    Then the City center area option is selected

  # A second arrow key can be pressed while the first results request is still in flight. The form replaces that request, so
  # the last selection is the one the page shows, and no earlier swap lands after it (P8T-08 follow-up).
  # Behaviour: AYB-095
  Scenario: A second arrow key pressed before the results arrive keeps the last selection
    Given a reader opens the cost-of-living calculator with the results held
    When the reader focuses the City center area option and presses the right arrow key and then the left arrow key before the results arrive
    And the held results arrive
    Then the City center area option is selected

  Scenario: The gross salary input is shown on the Savings tab only
    Given a reader opens the cost-of-living calculator on the Cost tab
    Then no gross salary input is shown
    When the reader opens the Savings tab
    Then a labelled gross monthly salary input shows the USD currency indicator

  # A wide results table scrolls inside its own region, so a keyboard reader can focus it and scroll with the arrow
  # keys instead of tabbing into a cut-off cell link (UWT-11).
  # Behaviour: AYB-121
  Scenario Outline: Each calculator tab's wide table is a focusable labelled region
    Given a reader opens the cost-of-living calculator on the "<tab>" tab with results
    Then the wide table is a focusable region labelled "<label>"

    Examples:
      | tab      | label                |
      | Cost     | Cost of living table |
      | Savings  | Savings table        |
      | Min-role | Minimum role table   |

  # The gross salary and my gross inputs start empty when no salary is entered, as the old page's fields do, so a click at
  # the end never prepends a digit to a prefilled zero. The address still omits an unset salary (P8T-20, UWT-017).
  # Behaviour: AYB-107
  Scenario: The gross salary input starts empty when no salary is entered
    Given a reader opens the cost-of-living calculator on the Savings tab with no gross salary
    Then the gross monthly salary input is empty
    And the page address does not carry a gross salary

  # The savings figures follow the typed salary after a short pause, without the reader leaving the field. The field keeps
  # focus and the typed value while the results refresh (P8T-20, UWT-017, EWT-16).
  # Behaviour: AYB-108
  Scenario: The savings figures follow the gross salary after a pause without leaving the field
    Given a reader is on the Savings tab with the gross monthly salary input focused
    When the reader types a gross monthly salary and pauses without leaving the field
    Then the savings figures update for the typed salary
    And the gross monthly salary input keeps focus and the typed value
    When the reader then leaves the field
    Then one results request has been sent for that salary

  # A digit typed once the results have refreshed goes to the end of the salary. The swap must not move the caret of the
  # salary field to its start, which would put the digit in front of the typed figure (P8T-20, EWT-16).
  # Behaviour: AYB-108
  Scenario: A digit typed after the results refresh is added to the end of the gross salary
    Given a reader is on the Savings tab with the gross monthly salary input focused
    When the reader types a gross monthly salary and pauses without leaving the field
    And the reader types one more digit at the end of the field
    Then the gross monthly salary input shows the digits 45000

  # P6-Fix-Calc (P6P-11): the minimum-role baseline inputs match the old page. The salary currency is a segmented
  # toggle between the salary city's currency and USD, shown only for a non-USD city. An unset salary or reference city
  # resolves to the first city, as the old page does. Public schooling shows the foreigner note.
  Scenario: The salary currency toggle offers the salary city's currency and USD
    Given a reader opens the minimum-role tab with my salary as the baseline in Singapore
    Then a segmented salary currency control offers the SGD and USD options

  Scenario: A salary baseline with no salary city uses the first city and shows the results
    Given a reader opens the minimum-role tab with my salary as the baseline and a gross salary but no salary city
    Then the minimum-role results table is shown without an empty state

  Scenario: Public schooling shows the foreigner note
    Given a reader opens the cost-of-living calculator with one school-age child and public schooling chosen
    Then a note says public schooling is not open to foreign residents everywhere

  # Each tab link keeps every shared input of the page, so switching tab never resets them. Only the city clears, and
  # only when the reader leaves the cost tab, as the old calculator does (P8T-04, EWT-04).
  # Behaviour: AYB-080
  Scenario: Switching tab keeps the shared inputs and clears only the city outside the cost tab
    Given a reader has chosen a region, a country, a city, a household, a school type, and an area on the cost tab
    When the reader selects the Savings tab
    Then the region, country, household, school type, and area stay chosen
    And the city is cleared

  # The city and country links of a cost table row, and the back link of the city detail, keep the shared inputs. A city
  # link adds the city's country and region, a country link adds its region, and the back link drops only the city, as
  # the old selects merge the scope and keep the rest of the state (P8T-24).
  # Behaviour: AYB-105
  Scenario: The city and country links of the cost table keep the shared inputs, and the back link keeps them too
    Given a reader has chosen a region, a household, a school type, and an area on the cost table
    When the reader follows the city link of the first cost table row
    Then the city is chosen with its country and region
    And the household, school type, and area stay chosen
    When the reader goes back to all cities
    Then the city is cleared
    And the region, country, household, school type, and area stay chosen on the cost tab
    When the reader follows the country link of the first cost table row
    Then the country is chosen with its region
    And the household, school type, and area stay chosen

  # The default calculator shows no reset beside the area choice, because the old page shows none there. While the
  # school type is disabled no option shows as selected; its value still travels with the form (P8T-18, DWT-006 3 and 4).
  # Behaviour: AYB-093
  Scenario: The default calculator shows no reset control, and a disabled school type shows no selection
    Given a reader opens the cost-of-living calculator with no school-age children
    Then no reset control is shown beside the area choice
    And no school-type option is shown as selected

  # The Clear control beside the region is the old app's small underlined text button, with no box. A boxed control is
  # wider than the old text: at tablet width the City field wrapped onto a second row and the page grew 57 px (P8T-18,
  # design-parity row calculator filters at 768 px). The old page keeps the region, country, and city fields on one row.
  # Behaviour: AYB-102
  Scenario: The region clear control is a text button and the geography fields keep one row at tablet width
    Given a reader has selected a region and a country
    When the reader views the calculator filters at "768" pixels wide
    Then the region clear control is a small underlined text button with no box
    And the region, country, and city fields share one row

  Scenario: The cost table shows the Country column immediately left of the City column
    Given a reader has chosen a region, a household, a school type, and an area on the cost table
    Then the results table shows the Country column immediately left of the City column

  Scenario: The savings table shows the Country column immediately left of the City column
    Given a reader opens the cost-of-living calculator on the "Savings" tab with results
    Then the results table shows the Country column immediately left of the City column

  Scenario: Every money cell of the cost table shows its local currency amount and its USD equivalent
    Given a reader has chosen a region, a household, a school type, and an area on the cost table
    Then every money cell of the results table shows its local currency amount and its USD equivalent

  Scenario: Every money cell of the savings table shows its local currency amount and its USD equivalent
    Given a reader opens the cost-of-living calculator on the "Savings" tab with results
    Then every money cell of the results table shows its local currency amount and its USD equivalent

  Scenario: The minimum-role table never lists the local currency before the display currency
    Given a reader opens the cost-of-living calculator on the "Min-role" tab with results
    Then no money cell of the minimum-role table shows its local currency before its display currency

  Scenario: Each calculator tab is described by its own description element
    Given a reader opens the cost-of-living calculator
    Then each calculator tab is described by its own description element

  Scenario Outline: An invalid deep-link value returns its control to the default
    Given a deep link to the cost-of-living calculator with the query "<query>"
    Then the "<control>" control shows its default "<default>"

    Examples:
      | query             | control | default       |
      | adults=4          | Adults  | 1             |
      | country=Indonesia | Country | All countries |
      | city=atlantis     | City    | All cities    |

  Scenario: The city detail back link keeps the explicit geography scope and drops the city
    Given a reader is on the single-city detail with the query "region=asean&country=sg&city=singapore"
    Then the back link to all cities keeps "region=asean&country=sg" and drops the city

  Scenario Outline: Each calculator control is at least 44 pixels tall
    Given a reader views the "<tab>" tab of the cost-of-living calculator at "<width>" pixels wide
    Then the "<control>" control is at least 44 pixels tall

    Examples:
      | tab      | width | control                |
      | Cost     | 375   | segmented radio        |
      | Min-role | 320   | baseline source option |
      | Min-role | 375   | baseline source option |
      | Cost     | 375   | tab trigger            |
      | Cost     | 375   | geo-filter select      |

  # Old www: cost-of-living-calculator (URL-001, URL-002, URL-012). An invalid deep-link value is reset to its default on load and removed from the address.
  Scenario Outline: An invalid deep-link value falls back to its default and the address is rewritten on load
    Given a reader opens the cost-of-living calculator with the query "<query>"
    Then the "<control>" control shows its default "<default>"
    And the page address no longer carries the "<param>" parameter

    Examples:
      | query             | control | default       | param   |
      | adults=4          | Adults  | 1             | adults  |
      | country=Indonesia | Country | All countries | country |
      | city=atlantis     | City    | All cities    | city    |

  # Old www: cost-of-living-calculator (URL-006, AC-12). A city-only entry returns to the cost tab without the scope it derived.
  Scenario Outline: The city detail back link returns to the calculator without a derived scope
    Given a reader opens the single-city detail with the query "<query>"
    When the reader reads the city detail back link
    Then the back link points to "<back_link>"
    And the back link does not include "city"

    Examples:
      | query                                   | back_link                                                   |
      | region=asean&country=sg&city=singapore  | /en/tools/cost-of-living-calculator?region=asean&country=sg |
      | city=london                             | /en/tools/cost-of-living-calculator                         |

  # Old www: cost-of-living-calculator (AYW-058). Opening the empty savings state moves focus to the gross salary input.
  Scenario: The savings empty state moves focus to the gross monthly salary input
    Given a reader opens the cost-of-living calculator on the Savings tab with no gross salary
    Then the savings empty-state prompt is shown
    And the gross monthly salary input has keyboard focus
