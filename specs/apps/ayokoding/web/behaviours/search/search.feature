Feature: Locale-scoped site search

  As a reader looking for a topic
  I want relevant lessons and tools in the current language
  So that I can reach the right material quickly

  Background:
    Given the app is running

  # Behaviour: AYB-035
  Scenario: The keyboard shortcut opens search with input focus
    When a reader presses the platform's search shortcut
    Then the search dialog opens
    And the search input receives focus

  # Behaviour: AYB-036
  Scenario: Results stay within the current locale
    Given matching published content exists in both supported locales
    When a reader searches for the matching term in one locale
    Then results link only to that locale's published content
    And each result shows a title, section path, and matching excerpt

  Scenario: Empty search input does not display stale results
    Given the search dialog has results for an earlier query
    When the reader clears the query to whitespace
    Then the earlier results disappear
    And the dialog remains usable without an error

  Scenario: Choosing a result closes search and opens its destination
    Given a reader has search results for a published page
    When the reader chooses that result
    Then the corresponding content route opens
    And the search dialog closes

  # Each interactive tool is found by the name its locale's tools index shows, and still by its earlier keywords (P8T-03).
  # Behaviour: AYB-082
  Scenario Outline: Search finds each interactive tool by its displayed name in the reader's locale
    When a reader searches for "<query>" in "<locale>" for an interactive tool
    Then the "<tool>" tool page appears as a result in "<locale>"

    Examples:
      | locale | query              | tool                      |
      | en     | cost of living     | cost-of-living-calculator |
      | en     | Cost Calculator    | cost-of-living-calculator |
      | en     | AI Model Benchmark | ai-benchmark              |
      | en     | AI Benchmark       | ai-benchmark              |
      | id     | kalkulator         | cost-of-living-calculator |
      | id     | tolok ukur         | ai-benchmark              |
      | id     | benchmark          | ai-benchmark              |

  # Behaviour: AYB-037
  Scenario: Escape returns focus to the search opener
    Given the search dialog is open
    When the reader presses Escape
    Then the search dialog closes
    And focus returns to the control that opened it

  # Behaviour: AYB-037
  Scenario: Tab stays inside the open search dialog
    Given the search dialog is open
    When the reader presses Tab past the last control
    Then focus stays inside the search dialog
    When the reader presses Shift+Tab before the first control
    Then focus stays inside the search dialog
    When the reader presses Escape
    Then focus returns to the control that opened it

  # Behaviour: AYB-036
  Scenario: ArrowDown from the search input moves to the first result
    Given the search dialog shows results for a query
    When the reader presses ArrowDown in the search input
    Then focus moves to the first result link
    When the reader presses ArrowUp on the first result link
    Then focus returns to the search input

  # Enter opens the first result without arrowing to it, as the old dialog's auto-selected first item does. The results
  # must be for the query now typed; otherwise Enter searches again (P8T-22, UWT-020).
  # Behaviour: AYB-110
  Scenario: Enter in the search input opens the first result when the results are for the typed query
    Given the search dialog shows results for a query
    When the reader presses Enter in the search input without choosing a result
    Then the page of the first result opens

  # Behaviour: AYB-110
  Scenario: Enter in the search input searches again when the results are not for the typed query
    Given the search dialog shows results for a query
    And the reader has typed a different query in the search input
    When the reader presses Enter in the search input without choosing a result
    Then the search runs for the typed query
    And the search dialog stays open

  # Behaviour: AYB-036
  Scenario Outline: Search results are announced politely in the reader's language
    When a reader searches for "<term>" in "<locale>" from the search dialog
    Then the search dialog has a polite and atomic status region
    And the status region states the result count in "<locale>"

    Examples:
      | locale | term  |
      | en     | hello |
      | id     | halo  |

  @real-corpus
  Scenario: Search finds a page that exists only in the real corpus
    Given a page exists in the real corpus and in no fixture
    When a reader searches for a term from that page
    Then the search fragment lists that page

  # Behaviour: AYB-071
  Scenario Outline: A search with no match says so in the reader's language
    When a reader searches for a term that matches no page in "<locale>"
    Then the search page says "<message>"

    Examples:
      | locale | message          |
      | en     | No results found |
      | id     | Tidak ada hasil  |

  # An empty search is not a failed search: the page prompts for a query with a next step instead of answering
  # "No results found" with no way forward (UWT-12).
  # Behaviour: AYB-122
  Scenario Outline: An empty search prompts for a query in the reader's language
    When a reader opens the search page in "<locale>" with no query
    Then the search page prompts with "<message>"

    Examples:
      | locale | message                                                              |
      | en     | Type a query above to search lessons and tools.                      |
      | id     | Ketik kata kunci di atas untuk mencari pelajaran dan alat.           |
