Feature: Landing Page
  As a site visitor
  I want to see the platform mission and key links on the home page
  So that I can quickly understand what OSE Platform is and where to go next

  Background:
    Given the app is running

  # Behaviour: OSE-WEB-008
  Scenario: The landing page is served at / with the site title
    When the landing page is rendered
    Then the page title is "OSE Platform"

  # Behaviour: OSE-WEB-008
  Scenario: Hero shows the title and mission description
    When the landing page is rendered
    Then the hero section displays the title "Open Sharia Enterprise Platform"
    And the hero section displays a description of the platform mission

  # Behaviour: OSE-WEB-008
  Scenario: Hero links to About and to GitHub
    When the landing page is rendered
    Then the hero section contains a "Learn More" link to "/about"
    And the hero section contains a "GitHub" link

  # Behaviour: OSE-WEB-008
  Scenario: The hero shows the platform tagline
    When the landing page is rendered
    Then the hero section shows the tagline "Built in the Open · Sharia-Compliant · Enterprise-Ready"

  # Behaviour: OSE-WEB-008
  Scenario: The hero describes the platform mission in full
    When the landing page is rendered
    Then the hero section shows the paragraph "Open-source (MIT) platform for Sharia-compliant enterprise solutions. Starting with individual productivity tools, expanding to MSME, then enterprise."

  # Behaviour: OSE-WEB-008
  Scenario: The landing page explains why the platform is open source
    When the landing page is rendered
    Then the home page has the heading "Why Open Source?"
    And the page lists the reason "Transparency & Trust"
    And the page lists the reason "Accessible Code"
    And the page lists the reason "Converts to MIT"

  # Behaviour: OSE-WEB-008
  Scenario: The landing page notes that the platform is in pre-alpha development
    When the landing page is rendered
    Then the page shows the note "Currently in pre-alpha development."

  # Behaviour: OSE-WEB-008
  Scenario: The header links to Updates, About, Documentation, and GitHub
    When the landing page is rendered
    Then the header contains a "Updates" link to "/updates"
    And the header contains a "About" link to "/about"
    And the header contains a "Documentation" link to "https://github.com/wahidyankf/ose-public/tree/main/docs"
    And the header contains a "GitHub" link to "https://github.com/wahidyankf/ose-public"

  # Behaviour: OSE-WEB-008
  Scenario: The landing page offers GitHub and RSS feed icon links with accessible names
    When the landing page is rendered
    Then the page has an icon link named "GitHub" to "https://github.com/wahidyankf/ose-public"
    And the page has an icon link named "RSS feed" to "/feed.xml"

  # Behaviour: OSE-WEB-008
  Scenario: The footer shows the copyright line and the AyoKoding link
    When the landing page is rendered
    Then the footer shows the copyright line for Open Sharia Enterprise Platform under MIT
    And the footer contains a "AyoKoding" link to "https://www.ayokoding.com"
