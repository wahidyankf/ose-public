Feature: Course catalog and learning paths

  As a learner choosing what to study
  I want clear course metadata and consistent learning paths
  So that I can understand prerequisites and follow the intended order

  Background:
    Given the app is running

  # Behaviour: AYB-016
  Scenario: The course catalog lists current courses by category
    When a learner opens the course catalog
    Then courses are grouped by their authored categories
    And each course shows its title, description, format, and applicable effort estimate
    And no catalog count depends on a frozen copy of the shared corpus

  # The old catalog's course card title is a heading (201 headings on the old page: the page title, 18 category headings, and
  # one third-level heading for each of the 182 course cards).
  Scenario: Each catalog course title is a third-level heading under its category heading
    When a learner opens the course catalog
    Then each course in the catalog is a third-level heading under its category heading

  # Behaviour: AYB-053
  Scenario: An outline course is not presented as a completed lesson collection
    Given a course is currently marked as outline-only
    When a learner opens its landing page
    Then the course header shows its outline badge in the meta row, as the old landing does
    And the outline status sentence is available to assistive technology without visible height
    And it is not presented as fully completed by having no learning pages

  # Behaviour: AYB-020
  Scenario: A path uses the current manifest's phase order
    Given a valid path manifest contains ordered phases and course membership
    When a learner opens that path
    Then its roadmap and course controls follow the manifest's phase order
    And phase labels and course position numbers agree across the page

  # Behaviour: AYB-017
  Scenario: A course page names each prerequisite with its title and link
    Given a published course declares prerequisites
    When a learner opens its course landing page
    Then each prerequisite is shown with its current title and canonical route

  Scenario: A path never places a prerequisite after its dependent course
    Given a valid path manifest contains ordered phases and course membership
    When a learner opens that path
    Then the path does not place a required core prerequisite after its dependent course

  Scenario: Invalid path context falls back to canonical course navigation
    Given a course URL contains a path identifier that is missing or does not contain that course
    When a learner opens that URL
    Then the course still renders its breadcrumb back to the course catalog
    And no path-specific control claims the invalid path is active

  # Behaviour: AYB-056
  @fixture
  Scenario: A malformed path definition is left out and other paths still open
    Given the manifest collection contains one malformed file and one valid path
    When the path collection is loaded
    Then the valid path remains available
    And the malformed file is excluded with a developer diagnostic

  # Behaviour: AYB-020
  # Behaviour: AYB-053
  @fixture
  Scenario: An empty path category shows an intentional empty state
    Given a path category currently contains no published paths
    When a learner opens that category
    Then the page explains that no paths are available in that category
    And the rest of the learning navigation remains usable

  # An unknown category, an unknown arc, and a path identifier with an extra segment are not paths, so they answer the
  # localized not-found page. The empty state above stays for a known category that has no published paths.
  # Behaviour: AYB-020
  # Behaviour: AYB-053
  Scenario Outline: An unknown path category or arc answers not found
    When a learner opens "<route>"
    Then the response status is 404
    And the page is the localized not-found page
    And the page does not say that no paths are available

    Examples:
      | route                                         |
      | /en/learn/paths/not-a-category                |
      | /en/learn/paths/careers/not-a-real-arc        |
      | /en/learn/paths/skills/not-a-real-parity-page |
      | /id/learn/paths/not-a-category                |
      | /id/learn/paths/careers/not-a-real            |

  # The two draft index pages are unpublished source in the real corpus. Their routes answer not found, and the sitemap
  # and the feed never list them.
  # Behaviour: AYB-020
  @real-corpus
  Scenario: A draft path index page answers not found and is not listed
    Given the real corpus holds the draft index pages of the e2e fixture paths
    When a learner opens each of them
    Then each answers 404
    And neither appears in the sitemap or the feed

  # Behaviour: AYB-053
  # A populated category ends with its path cards and no separate navigation block below them; the old category page has
  # only the group wrapper in its main column. The empty state keeps the learning navigation (scenario above).
  Scenario: A populated path category lists its paths with no separate learning navigation block
    Given a path category currently contains published paths
    When a learner opens that category
    Then the page lists the category's paths in arc groups
    And the page has no separate learning navigation block

  # The old category page shows the category's own content description under its heading, not a shorter strapline.
  Scenario: A populated path category opens with its own description under its heading
    Given a path category currently contains published paths
    When a learner opens that category
    Then the page shows the category's own description under its heading

  # The old course page names the paths that include the course in a navigation landmark ("This course is part of").
  Scenario: A course that belongs to a path names its paths in a navigation landmark
    Given a valid path manifest contains ordered phases and course membership
    When a learner opens a course in that path
    Then the course page names its paths in a navigation landmark
    And the landmark is labelled "This course is part of"

  # Both witnesses are found by rule in the real corpus: the first course card of the catalog and the first path card of
  # the paths hub, in page order. No course or path title is named here.
  @real-corpus
  Scenario: The catalog opens a real course and a real path from their cards
    Given the real corpus has courses in the catalog and paths in the paths hub
    When a learner follows the link of a course card and the link of a path card
    Then each link opens a page whose title heading is the title shown on its card

  # The Start course link opens the best first page of the course, by the old app's rule: learning/overview when it is a
  # real page, else the first page of the learning subtree, else the top-level overview. Each row is a real course.
  # Behaviour: AYB-074
  @real-corpus
  Scenario Outline: Start course opens the best first page
    Given the course <course> is open on its landing page
    When a learner activates "Start course" on the course landing page
    Then the page <best first page> opens
    And that page is not inside a folder that has no index page

    Examples:
      | course                          | best first page                                                     |
      | sql-essentials                  | /en/learn/courses/sql-essentials/learning/overview                  |
      | capstone-data-pipeline          | /en/learn/courses/capstone-data-pipeline/learning/capstone/overview |
      | capstone-first-working-software | /en/learn/courses/capstone-first-working-software/overview          |
      | just-enough-python              | /en/learn/courses/just-enough-python/learning/overview              |

  # A course with no published page in a locale has no landing there: the locale answers the localized not-found page
  # and the sitemap lists no course landing for it. The fixture course "web" has pages in English only.
  # Behaviour: AYB-075
  @fixture
  Scenario: A course with no pages in the locale is not offered as a course landing
    Given a course has no published page in the Indonesian locale
    When a reader opens that course in the Indonesian locale
    Then the reader is shown the localized not-found page
    And the Indonesian sitemap does not list the course

  # A course with no published page in a locale is not offered as a course landing there either: the Indonesian catalog
  # card and the Indonesian path syllabus row link to the course's landing in the locale where it is published, instead
  # of leading to a not-found page. The fixture course "web" has pages in English only; the backend-id path holds it.
  # Behaviour: AYB-117
  @fixture
  Scenario: A course with no pages in the locale links to its available landing
    Given a course has no published page in the Indonesian locale
    When a reader opens the Indonesian course catalog
    Then the course card links to the course's English landing
    When a reader opens the Indonesian path holding that course
    Then the syllabus row links to the course's English landing

  # The catalog card title sets in the old tight tracking as well as the old size, weight, and leading, so a title wraps
  # where the old title wraps. "Build Automation and Task Runners" is one line at 1280 and 375 pixels and two lines at 768
  # pixels in the old app (P8T-23, DWT-012).
  # Behaviour: AYB-114
  Scenario Outline: Each catalog course title sets in the old tight tracking at "<width>" pixels wide
    When a learner opens the course catalog at "<width>" pixels wide
    Then each catalog course title sets in the old size, weight, leading, and tight tracking
    And "Build Automation and Task Runners" wraps to <wrap>

    Examples:
      | width | wrap      |
      | 1280  | one line  |
      | 768   | two lines |
      | 375   | one line  |

  Scenario: A course page shows its prerequisites list and its paths list at most once
    Given a published course declares prerequisites
    When a learner opens its course landing page
    Then the page has exactly one prerequisites list
    And the page has at most one "This course is part of" list

  Scenario: A course that declares no prerequisites shows no prerequisites heading or list
    Given a published course declares no prerequisites
    When a learner opens the landing page of that course
    Then the page has no prerequisites heading and no prerequisites list

  @real-corpus
  Scenario: An arc landing renders one full card per role
    Given the real corpus has a career arc with published paths
    When a learner opens that arc's landing page
    Then each role card of the arc shows its title, its size, and its progress

  # Old www: skills-fixed-arc-statement (AYW-117). Each skills path card carries the three ramp milestones as a compact strip.
  @real-corpus
  Scenario: Each skills path card shows the ramp milestone strip
    Given the real corpus has skills paths in the paths hub
    When a learner opens the skills category landing
    Then each skills path card shows the ramp milestones "Dangerous", "Comfortable", and "Confident" in that order

  # Old www: paths-hub-category-grouping (AYW-116). A path card says who the path is for, its size, its time, its progress, and links to it.
  @real-corpus
  Scenario: A path card shows who the path is for, its size, its estimated time, its progress in words, and a View path link
    Given the real corpus has a path with a description, core phases, and estimated hours
    When a learner opens the paths hub
    Then that path card shows its description as who the path is for
    And the card states its size in core phases and its estimated time
    And the card states its progress in words
    And the card ends with a "View path" link to that path

  # Old www: paths-hub-category-grouping (AYW-119). A path with one core phase reads its phase count in the singular.
  @fixture
  Scenario: Path cards read singular for one core phase
    Given a published path has one core phase
    When a learner opens the paths hub
    Then that path card reads "1 core phase" and never "1 core phases"

  # Old www: skills-path-landing-body (AYW-131). An assumed course with no page in the locale shows its readable title.
  @fixture
  Scenario: An assumed course with no page in this locale shows a readable title, not a raw slug
    Given a path assumes a course that has no page in Indonesian
    When a reader opens that path's landing page in Indonesian
    Then the "Before you start" note links to that course by its readable title
    And no link in that note shows the raw course slug

  # Old www: skills-path-landing-body (AYW-156). The paths hub and a path landing read in Indonesian under /id.
  @fixture
  Scenario: The paths hub and path landing read in Indonesian under /id
    When a reader opens the paths hub at /id/learn/paths
    Then the hub's course library link reads "Jelajahi seluruh pustaka kursus"
    When a reader opens a path that assumes courses at /id
    Then the "Before you start" heading reads "Sebelum memulai"

  # Old www: prerequisite-display (AYW-142). A prerequisite link keeps the path context only when that course is in the active path.
  @fixture
  Scenario: A prerequisite link keeps the path context only when that course belongs to the active path
    Given a course in an active path declares one prerequisite in that path and one outside it
    When a learner opens that course in the path context
    Then the link to the prerequisite in the path keeps the path context
    And the link to the prerequisite outside the path opens its canonical course page without a path context

  # Old www: path-order-nav (AYW-138). On a phone, the path readout states the course position as course k of N.
  @fixture
  Scenario: The path readout states the course position as course k of N on a phone
    Given a reader on a phone opens the course "go-web" in the path "backend-id"
    Then the path readout reads "course 2 of 3"
