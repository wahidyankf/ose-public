Feature: Browse and tools index over HTTP

  As a reader looking for a section or a tool
  I want index pages that list every section and tool of a locale
  So that I can find content without knowing its address

  Background:
    Given the app is running

  Scenario: The browse page lists every top-level section of the locale
    Given the English tree has two top-level sections and the Indonesian tree has three
    When a reader requests the browse page of each locale
    Then each page lists exactly its locale's sections with links in that locale

  Scenario: The tools index lists both tools with their descriptions in the locale
    When a reader requests the tools index in a locale
    Then both tools appear with that locale's link text and description
    And each link opens its tool page
