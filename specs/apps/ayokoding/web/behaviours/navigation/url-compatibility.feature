Feature: Old-site URL compatibility over HTTP

  As a reader following a link from the previous site
  I want its redirects to reach the current page
  So that the addresses people already hold keep leading to content

  Background:
    Given no fixture is selected

  Scenario: A temporary redirect of the previous site becomes permanent
    When a visitor requests "/en/learn/information-security/by-example"
    Then the response permanently redirects with status 308 to "/en/learn/information-security/by-example/foundations"

  Scenario: A redirect chain ends in a successful page within five hops
    Given an old address of the previous site leads through a chain of redirects
    When a reader follows that chain from the old address
    Then the reader reaches a page that answers 200
    And the chain takes no more than five hops
