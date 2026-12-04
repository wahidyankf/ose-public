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

  @real-corpus
  Scenario: Every URL of the previous site still answers
    Given the inventory of the previous site's URLs and redirect sources
    When a crawler requests each one
    Then each answers 200, or a chain of at most five permanent 308 responses that ends in 200
    And none answers 404

  @real-corpus
  Scenario: Every sitemap entry of this site answers directly
    Given the new site's sitemap lists its canonical URLs
    When a crawler requests each listed URL
    Then each answers 200 without a redirect

  Scenario: The retired RPC interface is not served
    When a visitor requests "/api/trpc/meta.health"
    Then the response is the ordinary not-found page without internals
