Feature: Browser learning progress

  As a learner without an account
  I want progress stored in this browser only
  So that I can resume learning without uploading my learning history

  Background:
    Given the app is running

  # Behaviour: AYB-043
  Scenario: Completion survives a reload
    Given a reader has no saved progress
    When the reader marks a learning page complete and reloads it
    Then the page remains marked complete

  Scenario: Progress is never sent to the server
    Given a reader has no saved progress
    When the reader marks a learning page complete and reloads it
    Then no HTTP request or htmx request carries the stored progress record

  Scenario: Progress saved on an earlier visit shows when the reader returns
    Given this origin contains a valid ayokoding-learn-progress-v1 record
    When the reader opens its saved course and path
    Then the saved completed pages and visit context appear correctly
    And the stored record keeps its version 1 schema

  Scenario: Completion belongs to the course across its paths
    Given a course appears in two paths
    And the reader has completed its learning pages through the first path
    When the reader opens the second path
    Then the course shows the same completed state

  # Behaviour: AYB-043
  Scenario: A completed learning page is marked in the course contents
    Given a course landing lists its learning pages in its contents
    And the reader has completed one of those learning pages
    When the reader opens the course landing page
    Then the contents link of the completed page carries a completed mark
    And the contents link of a page not completed carries no mark

  # Behaviour: AYB-043
  Scenario: A completion control can undo a completed page
    Given a learning page is marked complete
    When the reader activates its completion control again
    Then the page becomes incomplete
    And the course completed-page count decreases by one

  # Behaviour: AYB-046
  Scenario: Blocked storage keeps progress for the current visit
    Given the browser refuses storage reads and writes
    When the reader marks a learning page complete
    Then completion remains available for the current visit
    And a notice explains that progress cannot be saved
    And the page stays usable without an error

  Scenario: Corrupt saved progress is ignored and the reader can still read and complete pages
    Given the saved progress record is invalid
    When the reader opens a course and marks a page complete
    Then the invalid record does not prevent reading or completion
    And a valid version 1 record replaces it when storage is available

  # Behaviour: AYB-044
  Scenario: Confirming reset clears learning progress and keeps other site settings
    Given a reader has saved progress and unrelated site settings
    When the reader confirms resetting learning progress
    Then the learning progress key is cleared
    And unrelated site settings remain unchanged

  Scenario: Cancelling reset preserves progress and restores focus
    Given a reader has saved progress
    When the reader opens reset confirmation and cancels it
    Then saved progress remains unchanged
    And focus returns to the reset control

  # Behaviour: AYB-044
  Scenario: The reset confirmation and status are in the Indonesian locale
    Given a reader has saved progress
    When the reader confirms resetting learning progress on the Indonesian Learn home
    Then the reset confirmation asks "Atur ulang semua progres? Ini menghapus semua halaman yang sudah selesai di browser ini. Tindakan ini tidak bisa dibatalkan."
    And the reset status says "Progres diatur ulang."

  # Behaviour: AYB-045
  Scenario: Another tab receives completion changes
    Given the same course is open in two tabs of this origin
    When the reader marks a learning page complete in one tab
    Then the other tab updates its progress without reloading

  Scenario: Progress saved at another site address is not imported
    Given a reader saved progress on the existing site at port 3101
    And the rewrite origin has no saved progress
    When the reader opens the rewrite at port 3102
    Then the rewrite does not claim to have imported the other origin's progress
    And the existing site's saved progress remains unchanged

  # Behaviour: AYB-064
  @real-corpus
  Scenario: A path landing shows the reader's stored progress
    Given the reader has completed lessons of a core course in this browser
    When the reader opens the landing page of a path that contains the course
    Then the start card counts the core courses the reader has finished
    And each phase counts the courses the reader has finished
    And each course row reads "In progress" or "Done" from its completed lessons

  # Behaviour: AYB-064
  @real-corpus
  Scenario: An extension summary counts the courses the reader has finished
    Given the reader has completed lessons of a core course in this browser
    When the reader opens the landing page of a path that contains the course
    Then each extension summary counts the courses the reader has finished

  # Behaviour: AYB-064
  @real-corpus
  Scenario: A phase line reads its status word, icon, and meter from its count
    Given the reader has completed lessons of a core course in this browser
    When the reader opens the landing page of a path that contains the course
    Then each phase line reads "Not started", "In progress", or "Done" from its completed courses

  # The lesson is found by rule in the real corpus: a published learning lesson of a real course. No title is named here.
  @real-corpus
  Scenario: Completion on a real lesson survives a reload
    Given a reader has no saved progress
    And the real corpus has a published learning lesson
    When the reader marks that lesson complete and reloads it
    Then that lesson remains marked complete
