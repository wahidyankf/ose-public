Feature: RSS Feed
  As a platform follower
  I want to subscribe to an RSS feed of updates
  So that I can receive new posts in my feed reader

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-005
  Scenario: Feed channel is titled OSE Platform Updates and links to the site
    Given the content repository contains update posts
    When the RSS feed is generated
    Then the feed has a channel with title "OSE Platform Updates"
    And the feed has a channel link to the site URL

  # Behaviour: OSE-WEB-005
  Scenario: Feed lists an item for every update
    Given the content repository contains update posts
    When the RSS feed is generated
    Then the feed contains item elements for each update

  # Behaviour: OSE-WEB-005
  Scenario: Every feed link is on the canonical host
    Given the content repository contains update posts
    When the RSS feed is generated
    Then every feed link is on the canonical host "www.oseplatform.com"

  # Behaviour: OSE-WEB-005
  Scenario: RSS feed entries contain required fields
    Given the content repository contains an update post with title "Phase 0 End" and date "2026-02-08"
    When the RSS feed is generated
    Then the feed entry has the title "Phase 0 End"
    And the feed entry has a publication date
    And the feed entry has a link to the update page
    And the feed entry has a description

  # Behaviour: OSE-WEB-005
  Scenario: Feed item links and guids are bare URLs
    Given the content repository contains update posts
    When the RSS feed is generated
    Then every feed item link and guid is a bare URL with no trailing slash

  # Behaviour: OSE-WEB-005
  Scenario: The feed response is cacheable
    When a visitor requests the path "/feed.xml"
    Then the path response has a max-age of at least 3600 seconds
