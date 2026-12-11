Feature: Bilingual accessible shell

  As a reader visiting the learning site
  I want familiar navigation in my chosen language
  So that I can read comfortably on a phone or computer

  Background:
    Given the app is running

  # Behaviour: AYB-014
  Scenario Outline: The page shell uses the route's language
    When a reader opens the "<locale>" home page
    Then the document language is "<locale>"
    And the header, footer, and primary controls use that language

    Examples:
      | locale |
      | en     |
      | id     |

  # Behaviour: AYB-040
  @fixture
  Scenario: The locale switch preserves an available translated destination
    Given a reader is on a page with a translation in the other supported locale
    When the reader switches locale
    Then the translated page opens in the other locale
    And the active locale control matches the destination

  # Behaviour: AYB-038
  Scenario: Keyboard readers can skip the repeated navigation
    When a keyboard reader activates the skip-to-content link
    Then focus moves to the main content
    And the next Tab press moves focus to the first control of the content, not the sidebar tree
    And the page retains a visible focus indicator

  Scenario Outline: The shell fits the viewport without document overflow
    When a reader opens a representative course page at "<width>" pixels wide
    Then the main content remains readable without horizontal document scrolling
    And the navigation uses the layout intended for that viewport

    Examples:
      | width |
      | 375   |
      | 768   |
      | 1280  |

  # Behaviour: AYB-039
  Scenario: Mobile navigation restores focus after dismissal
    Given a reader has opened the mobile navigation panel
    When the reader dismisses the panel with Escape
    Then the panel closes
    And focus returns to its opener

  # Behaviour: AYB-041
  Scenario: A selected theme survives a reload
    Given a reader has chosen the dark theme
    When the reader reloads the page
    Then the page uses the dark theme
    And the page uses the dark theme before the deferred scripts have run
    And theme text and controls remain accessible
    And the text of the page meets 4.5 to 1 and each control boundary meets 3 to 1 in the dark theme

  # Behaviour: AYB-042
  Scenario: A resized sidebar retains its width within supported bounds
    Given a reader has resized the desktop sidebar within the supported bounds
    When the reader opens another content page
    Then the sidebar uses the saved width
    And the content remains reachable at the current viewport size

  # The old desktop sidebar does not clip its section tree, so a tree taller than the article extends the page's length
  # (D44, coordinator decision, reversible).
  Scenario: A section tree taller than its article extends the page at desktop widths
    Given a course page whose sidebar section tree is taller than its article
    When a reader opens that page at a desktop width
    Then the page is at least as tall as the sidebar tree reaches
    And the footer is not covered by the tree

  # Behaviour: AYB-061
  Scenario: The closed mobile navigation panel and its overlay stay hidden on phones
    When a reader opens a representative course page at "375" pixels wide
    Then the mobile navigation panel and its overlay are closed

  # Behaviour: AYB-068
  Scenario: The language menu lists both languages and opens the chosen one
    Given a reader is on the English browse page with a query string
    When the reader opens the language menu
    Then the language menu lists English and Indonesia
    And the current language is marked in the language menu
    When the reader chooses Indonesia
    Then the Indonesian browse page with the same query string opens

  # Behaviour: AYB-069
  Scenario: The phone navigation sheet lists the primary links and the content tree
    Given a reader is on a course page at "375" pixels wide
    When the reader opens the navigation sheet
    Then the navigation sheet lists the primary links
    And the navigation sheet lists the content tree of the locale

  # Behaviour: AYB-070
  Scenario: The phone navigation sheet remembers the reader's width choice
    Given a reader has chosen the wide navigation sheet
    When the reader opens the page again
    Then the navigation sheet is wide
    And the navigation sheet offers the default and the wide widths

  # Behaviour: AYB-083
  Scenario Outline: The phone navigation sheet is a labelled modal dialog
    Given a reader is on the "<locale>" course page at "375" pixels wide
    When the reader opens the navigation sheet
    Then the navigation sheet is a modal dialog named "<name>"
    And the page behind the navigation sheet is inert

    Examples:
      | locale | name            |
      | en     | Navigation menu |
      | id     | Menu navigasi   |

  # Behaviour: AYB-084
  Scenario: Keyboard focus stays inside the open phone navigation sheet
    Given a reader is on a course page at "375" pixels wide
    When the reader opens the navigation sheet
    Then focus moves to the first control in the navigation sheet
    When the reader presses Tab on the last control in the navigation sheet
    Then focus wraps to the first control in the navigation sheet
    When the reader presses Shift+Tab on the first control in the navigation sheet
    Then focus wraps to the last control in the navigation sheet

  # Behaviour: AYB-085
  Scenario: The language menu answers the arrow, Home, and End keys and activates the focused language
    Given a reader is on the English browse page with a query string
    When the reader opens the language menu with the keyboard
    Then focus moves to the current language in the language menu
    When the reader presses ArrowDown in the language menu
    Then focus moves to the Indonesian entry of the language menu
    When the reader presses ArrowDown in the language menu
    Then focus wraps to the English entry of the language menu
    When the reader presses End in the language menu
    Then focus moves to the Indonesian entry of the language menu
    When the reader presses Enter in the language menu
    Then the Indonesian browse page with the same query string opens

  # Behaviour: AYB-086
  Scenario: Tab closes the language menu and the page order continues after the language control
    Given a reader is on the English browse page with a query string
    When the reader opens the language menu with the keyboard
    And the reader presses Tab in the language menu
    Then the language menu closes
    And focus leaves the language menu and moves forward in the page order, not back to its trigger

  # Behaviour: AYB-087
  Scenario Outline: The search button has an accessible name at phone width
    When a reader opens the "<locale>" home page at "375" pixels wide
    Then the search button's accessible name is "<name>"

    Examples:
      | locale | name     |
      | en     | Search... |
      | id     | Cari...   |

  # Behaviour: AYB-090
  Scenario: Chrome links inside the lesson article keep their own style
    Given a reader is on a course lesson that has a previous lesson
    Then the breadcrumb links use the muted text colour without underline
    And the course title above the lesson has no underline
    And the previous lesson control has the arrow, the 12 pixel radius, and no underline

  # The language control keeps the English name "Switch language" in Indonesian too. The old app names it so in both
  # locales, the plan records this as parity with the old app (P8 manual note), and the design-parity harness finds the
  # control by that name, so a localized name would take the open-menu row out of the comparison.
  # Behaviour: AYB-101
  Scenario Outline: The language control has the old app's English accessible name in both locales
    When a reader opens the "<locale>" home page at "375" pixels wide
    Then the language control's accessible name is "Switch language"

    Examples:
      | locale |
      | en     |
      | id     |

  # Every page title is the page's own title followed by the site name, as the old app's root layout sets it (D51).
  # The home page is the bare site name in both locales. Each page title is localized in the page's locale, the same
  # word as the page's own heading, so an Indonesian page never carries an English title.
  # The lesson row names the seeded go-basics lesson, so the outline carries @fixture and runs on the parity fixture.
  # Behaviour: AYB-103
  @fixture
  Scenario Outline: The page title names the page and ends with the site name, and the home page is the bare site name
    When a reader requests the "<page>" page in the "<locale>" locale
    Then the page title is "<title>"

    Examples:
      | page        | locale | title                                    |
      | home        | en     | AyoKoding                                |
      | home        | id     | AyoKoding                                |
      | lesson      | en     | Hello World \| AyoKoding                 |
      | lesson      | id     | Halo Dunia \| AyoKoding                  |
      | calculator  | en     | Cost of Living Calculator \| AyoKoding  |
      | calculator  | id     | Kalkulator Biaya Hidup \| AyoKoding      |
      | benchmark   | en     | AI Model Benchmark \| AyoKoding          |
      | benchmark   | id     | Tolok Ukur Model AI \| AyoKoding         |
      | tools index | en     | Tools \| AyoKoding                       |
      | tools index | id     | Alat \| AyoKoding                        |
      | browse      | en     | Browse \| AyoKoding                      |
      | browse      | id     | Jelajahi \| AyoKoding                    |
      | learn home  | en     | Learn \| AyoKoding                       |
      | learn home  | id     | Belajar \| AyoKoding                     |
      | catalog     | en     | Courses \| AyoKoding                     |
      | catalog     | id     | Kursus \| AyoKoding                      |
      | paths       | en     | Paths \| AyoKoding                       |
      | path landing | en     | Backend \| AyoKoding                     |
      | course landing | en    | Go Basics \| AyoKoding                  |
      | search      | en     | Search \| AyoKoding                      |
      | search      | id     | Cari \| AyoKoding                        |
      | not found   | en     | Not Found \| AyoKoding                   |
      | not found   | id     | Tidak ditemukan \| AyoKoding             |

  # Behaviour: AYB-104
  Scenario: The Indonesian not-found page has an Indonesian page title
    When a reader requests the "not found" page in the "id" locale
    Then the page title is "Tidak ditemukan | AyoKoding"

  # A primary navigation link changes its text colour on hover and gains no underline, as the old header link does. Only
  # the current page keeps its underline (P8T-23, DWT-010).
  # Behaviour: AYB-111
  Scenario: A primary navigation link changes colour on hover and gains no underline
    Given a reader opens the "en" home page at "1280" pixels wide
    When the reader hovers over a primary navigation link that is not the current page
    Then that link changes its text colour and has no underline

  Scenario Outline: The phone navigation sheet labels its primary links in the page's language
    Given a reader is on the "<locale>" course page at "375" pixels wide
    When the reader opens the navigation sheet
    Then the navigation sheet labels its primary links "<learn>" and "<tools>"

    Examples:
      | locale | learn   | tools |
      | en     | Learn   | Tools |
      | id     | Belajar | Alat  |

  # Old www: responsive (AYW-051). The theme toggle offers light, dark, and system, and sets the page to the chosen theme.
  Scenario Outline: The theme toggle switches between light, dark, and system themes
    Given a reader is on a content page
    When the reader chooses the "<theme>" theme from the theme toggle
    Then the page is set to the "<theme>" theme

    Examples:
      | theme  |
      | light  |
      | dark   |
      | system |
