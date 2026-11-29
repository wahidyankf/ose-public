Feature: Published-content discovery

  As a reader or content crawler
  I want accurate discovery documents
  So that published pages can be found without exposing drafts or missing routes

  Background:
    Given the app is running

  Scenario: A content page carries its title, description, and canonical URL
    When a reader requests a published content page
    Then its HTML contains the current title, description, and canonical URL
    And its canonical link uses the configured origin

  Scenario: Alternate-language links list only available translations
    When a reader requests a published content page
    Then alternate-language links identify only available translations

  # Behaviour: AYB-026
  Scenario: The sitemap reflects the current published corpus
    Given the corpus contains published pages, draft pages, and a removed page
    When a crawler requests the sitemap
    Then it receives a successful XML sitemap response
    And the sitemap lists canonical published routes
    And draft and removed routes are absent

  Scenario: The sitemap lists every canonical route class under the configured origin
    When a crawler requests the sitemap
    Then it receives a successful XML sitemap response
    And the sitemap lists every canonical route class under the configured origin

  @real-corpus
  Scenario: A sitemap stays within the protocol's size limit
    When a crawler requests the sitemap
    Then the sitemap lists no more than 50000 URLs
    And the sitemap stays within 50 MB

  # Behaviour: AYB-027
  Scenario: The feed exposes the current published entries
    When a reader requests the RSS feed
    Then it receives a successful XML feed response
    And feed entries have the existing ordering, metadata, and canonical destinations
    And each feed entry links under the configured origin
    And each dated feed entry carries its publication date as pubDate
    And draft pages are absent

  # Behaviour: AYB-028
  Scenario: Robots instructions retain the current crawling contract
    When a crawler requests the robots document
    Then it receives a successful plain-text robots response
    And the crawling directives and sitemap reference match the current site contract
    And the sitemap reference is an absolute URL under the configured origin
