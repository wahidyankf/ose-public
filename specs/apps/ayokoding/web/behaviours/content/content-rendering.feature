Feature: Shared learning content rendering

  As a learner reading lessons
  I want the authored content and its interactive formats to remain intact
  So that changing the application framework does not change the lesson

  Background:
    Given the app is running

  Scenario: A section lists its pages by authored title and order
    Given a section contains published pages with valid titles, slugs, and weights
    When a reader opens that section
    Then page titles and links match their authored metadata
    And the pages follow the established weight and title ordering

  # Behaviour: AYB-055
  Scenario: A page with invalid metadata is not published
    Given a Markdown page has invalid required frontmatter
    When the content corpus is loaded
    Then that page is excluded from the published catalog
    And the developer receives a diagnostic identifying the invalid source

  Scenario: Authored tables render with the established article styling
    Given a lesson contains a table
    When a reader opens that lesson
    Then the authored table renders with the established article styling

  Scenario Outline: Authored <structure> renders with the established article styling
    Given a lesson contains a "<structure>" structure
    When a reader opens that lesson
    Then the authored "<structure>" renders with the established article styling

    Examples:
      | structure   |
      | task list   |
      | raw details |

  Scenario: A page has one title heading and an ordered outline
    Given a lesson with nested headings is open for its outline
    When a reader opens that lesson
    Then the page has one title heading with a normalized body outline

  Scenario: The table of contents links to body headings
    Given a lesson with body headings is open for its table of contents
    When a reader opens that lesson
    Then the table of contents links to stable body heading anchors

  # Behaviour: AYB-048
  Scenario Outline: Supported shortcodes remain interactive content
    Given a lesson contains a "<format>" shortcode fixture
    When a reader opens the fixture and activates its supported controls
    Then the "<result>" is available to the reader

    Examples:
      | format  | result                               |
      | callout | labeled admonition and authored body |
      | tabs    | selected tab's authored panel        |
      | steps   | ordered numbered learning steps      |

  # Behaviour: AYB-048
  Scenario: A YouTube shortcode shows an embedded video
    Given a lesson contains a "youtube" shortcode fixture
    When a reader opens the fixture and activates its supported controls
    Then the "YouTube video" is available to the reader

  Scenario: Relative Markdown links resolve from a section index
    Given a section index contains a relative Markdown link with a heading fragment
    When a reader follows that link
    Then the destination is resolved relative to that section's directory
    And the reader reaches the intended heading in the same locale

  # Behaviour: AYB-050
  Scenario: Copying a code block yields its exact source text
    Given a lesson contains annotated fenced code
    When a reader copies that code block
    Then the clipboard contains its exact source text and newlines

  Scenario: A code block shows its language label
    Given a lesson contains annotated fenced code
    When a reader opens that lesson
    Then the code block shows its language label and readable highlighting

  # Behaviour: AYB-088
  Scenario: A fenced block in a known language shows highlighted tokens
    Given a lesson contains annotated fenced code
    When a reader opens that lesson
    Then the code block's keywords and strings are wrapped in token spans
    And the code block keeps its line structure and its copy control

  # A single-line shell command highlights like its multi-line siblings: the shell lexers tokenise a one-line command
  # as one untyped run, so the fallback names the command and its flags (R2D-01).
  # Behaviour: AYB-123
  Scenario: A single-line shell command shows its command and flags in token spans
    Given a lesson contains a single-line shell command
    When a reader opens that lesson
    Then the command and its flags are wrapped in token spans

  # Behaviour: AYB-089
  Scenario: A fenced block in an unknown language shows escaped plain code with a copy control
    Given a lesson contains a fenced block in a language outside the bundled set
    When a reader opens that lesson
    Then the code block shows its source as escaped plain text without token spans
    And the code block keeps its language label and its copy control

  # Behaviour: AYB-049
  Scenario Outline: Math and diagrams render their authored meaning
    Given a lesson contains a "<format>" fixture
    When a reader opens the lesson
    Then the reader sees "<result>"
    And the source notation is not presented as the rendered result

    Examples:
      | format        | result                      |
      | inline math   | inline mathematical notation |
      | display math  | display mathematical notation |
      | Mermaid       | an accessible SVG diagram   |

  Scenario: Inline code wraps within the article on a phone
    Given a lesson contains a long inline token and a wide fenced code block
    When a reader opens it at 375 pixels wide
    Then inline code wraps within the article

  # Behaviour: AYB-050
  Scenario: A wide code block scrolls inside the article on a phone
    Given a lesson contains a long inline token and a wide fenced code block
    When a reader opens it at 375 pixels wide
    Then the fenced block scrolls internally without widening the document

  # The witness is found by rule in the real corpus: a published lesson of a course whose body has a fenced code block
  # and body headings, with a lesson before and a lesson after it in its course. No lesson title is named here.
  @real-corpus
  Scenario: A real lesson shows its outline, copyable code, and previous and next links
    Given the real corpus has a lesson with body headings, a fenced code block, and a lesson on each side of it
    When a reader opens that lesson
    Then the lesson shows a table of contents that links to its body headings
    And its code block offers a control that copies its source text
    And the lesson links to its previous lesson and its next lesson

  # A Mermaid diagram is fitted into the box its source reserves: it keeps the source box height, is no wider than its
  # natural width, and does not grow the page, as the old diagram does (P8T-23, DWT-014).
  # Behaviour: AYB-116
  @real-corpus
  Scenario: A Mermaid diagram is fitted into the box its source reserves
    Given the real corpus has a page with a Mermaid diagram
    When a reader opens that page at "1280" pixels wide
    Then the diagram is drawn inside the box its source reserves
    And the diagram is no wider than its natural width
    And the diagram does not change the height of the page
