Feature: Content Retrieval
  As a web client
  I want to retrieve and list markdown content pages over GraphQL
  So that I can render the correct page or listing with all required metadata

  Background:
    Given the API is running

  # Behaviour: OSE-WEB-001
  @graphql
  Scenario: Retrieve a page by slug
    Given the content repository contains a page with slug "about"
    When the content service retrieves the page by slug "about"
    Then the response contains the page title
    And the response contains rendered HTML content
    And the response contains extracted headings

  # Behaviour: OSE-WEB-001
  @graphql
  Scenario: Updates are listed newest first
    Given the content repository contains multiple update posts
    When the content service lists all updates
    Then the updates are returned sorted by date descending

  # Behaviour: OSE-WEB-001
  @graphql
  Scenario: Each update shows title, date, summary, and tags
    Given the content repository contains multiple update posts
    When the content service lists all updates
    Then each update contains title, date, summary, and tags

  # Behaviour: OSE-WEB-002
  @graphql
  Scenario: Draft pages are excluded from listings
    Given the content repository contains a draft page
    And the OSE_WEB_SHOW_DRAFTS environment variable is not set
    When the content service lists all updates
    Then the draft page is not included in the results

  # Behaviour: OSE-WEB-001
  @graphql
  Scenario: Non-existent slug returns null
    Given the content repository contains no page with slug "nonexistent"
    When the content service retrieves the page by slug "nonexistent"
    Then the response is null

  # Behaviour: OSE-WEB-002
  Scenario: The About page renders at /about with its title and content
    Given the content repository contains a page with slug "about"
    When a visitor opens the About page
    Then the page heading is the title of the About page
    And the page shows the headings of the About page

  # Behaviour: OSE-WEB-002
  Scenario: The Updates page lists the published updates newest first
    Given the content repository contains multiple update posts
    When a visitor opens the Updates page
    Then the update titles are listed newest first

  # Behaviour: OSE-WEB-002
  Scenario: Opening an unknown update URL returns 404
    When a visitor opens the update page for the slug "no-such-update"
    Then the response status is 404

  # Exemption(e2e): the e2e home starts one server that reads OSE_WEB_SHOW_DRAFTS once at process start and starts it with the variable false, so no public request reaches the true setting; alternative-proof: ose-www:test:unit / Setting OSE_WEB_SHOW_DRAFTS to true includes draft pages in listings
  @e2e-exempt
  # Behaviour: OSE-WEB-003
  Scenario: Setting OSE_WEB_SHOW_DRAFTS to true includes draft pages in listings
    Given the content repository contains a draft page
    And the OSE_WEB_SHOW_DRAFTS environment variable is "true"
    When the content service lists all updates
    Then the draft page is included in the results

  # Behaviour: OSE-WEB-003
  @graphql
  Scenario: Content is compiled into the build from the site content directory
    Given the site content directory is the content source of the build
    When the content service lists all updates
    Then every listed update is one of the files in that directory

  # Behaviour: OSE-WEB-011
  Scenario: Section index files are not published as updates
    Given the updates directory contains a section index file named "_index.md"
    When a visitor opens the Updates page
    Then no update title "Section Index Marker" is listed
    When a visitor requests the path "/updates/_index"
    Then the path response status is 404

  # Exemption(e2e): the public HTTP boundary has no route that writes content, and the e2e homes serve one fixed content directory; alternative-proof: ose-www:test:integration / Content compiled into the build is served without re-reading the content directory
  @e2e-exempt
  # Behaviour: OSE-WEB-012
  Scenario: Content compiled into the build is served without re-reading the content directory
    Given the content directory has been compiled into the build
    When an update file is changed on disk after the build
    Then a visitor opening the Updates page sees the content compiled into the build

  # Behaviour: OSE-WEB-002
  Scenario: The About page shows each heading once
    When a visitor opens the About page
    Then the heading "Mission" appears once in the page

  # Behaviour: OSE-WEB-011
  Scenario: Headings in a page carry anchor ids
    When a visitor opens the About page
    Then the heading "Mission" has the anchor id "mission"

  # Behaviour: OSE-WEB-011
  Scenario: A heading whose text ends in a hash keeps the hash
    When a visitor opens the About page
    Then the heading "Backend Languages: F# → Java → Rust → F#" appears once in the page
    And the heading "Backend Languages: F# → Java → Rust → F#" has the anchor id "backend-languages-f--java--rust--f"
    And the page has the heading text "Backend Languages: F# → Java → Rust → F#"

  # Behaviour: OSE-WEB-002
  Scenario: Apostrophes in page text stay ASCII as on the reference site
    When a visitor opens the About page
    Then the page has the heading text "What's Next"
