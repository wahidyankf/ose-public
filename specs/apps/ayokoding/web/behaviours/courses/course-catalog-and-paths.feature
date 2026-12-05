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
