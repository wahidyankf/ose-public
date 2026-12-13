Feature: One content tree and the generic route over HTTP

  As a reader following a link into the learning corpus
  I want every authored page and section to answer at its canonical path
  So that the addresses of the previous site keep reaching their content

  Scenario: Every kind of authored page is served at its canonical path
    Given the corpus holds the first page of each kind of authored page
    When a reader requests the canonical path of each of those pages
    Then every request answers 200
    And each page is served in its own locale

  Scenario: A nested lesson requested with its folders collapsed is not found
    Given a nested lesson sits in a folder under its learning track
    When a reader requests the lesson with that folder left out
    Then the response status is 404
    And the lesson's full path answers 200

  @real-corpus
  Scenario: A section path lists its children by authored title and order
    Given a section holds child pages with authored weights and titles
    When a reader requests the section's path
    Then the section lists each child in weight order, then by title

  Scenario: A section whose authored body already links its children lists each child once
    Given a section links each of its child pages in its authored body
    When a reader requests the section's path
    Then each child of the section is linked once in the page content

  Scenario Outline: A path with traversal or encoded separators returns the not-found page
    When a reader requests the path "<path>"
    Then the response status is 404
    And no response body names the corpus root

    Examples:
      | path                                                 |
      | /en/learn%2F..%2F..%2Fsecret                         |
      | /en/learn/courses/go-basics%2Flearning%2Fhello-world |
      | /en/learn/courses/go-basics/learning/a%5Cb           |

  # The edge in front of the app may refuse an encoded NUL byte with 400 before the request reaches the app. The app
  # answers the localized 404 for the same path, so either refusal is accepted. The body must not name the corpus root
  # in either case.
  Scenario: A path with an encoded NUL byte is refused without naming the corpus root
    When a reader requests the path "/en/learn/courses/go-basics/learning/a%00b"
    Then the response status is 404 or 400
    And no response body names the corpus root

  Scenario: A specific route wins over the generic content route
    Given a content page sits at the address of a specific route
    When a reader requests that address
    Then the specific route's page answers
    And the content page does not answer
