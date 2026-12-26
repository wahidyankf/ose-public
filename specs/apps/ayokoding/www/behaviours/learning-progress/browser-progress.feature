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
    And each course row with no completed lesson reads "Not started"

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

  # A course counts only the pages of its own sequence. The course landing, a lesson, and the path row read one completed
  # state, and a completed page outside the sequence never pushes a count above the course total.
  # Behaviour: AYB-076
  Scenario: A course reads the same completed state on every surface
    Given a reader has completed every page of a course in this browser
    And the reader has also completed a page that is not in the course sequence
    When the reader opens the course landing page
    Then the course landing reads the course total as pages done
    When the reader opens a lesson of the course
    Then the lesson count of pages done matches the stored record
    When the reader opens the landing page of a path that contains the course
    Then the course row of the path reads "Done"

  # The lesson's count and meter follow the completion control at once, with no page load in between.
  # Behaviour: AYB-077
  Scenario: Marking and undoing a lesson updates its visible count at once
    Given a reader has no saved progress
    When the reader marks a learning page of a course complete on its lesson page
    Then the lesson count of pages done matches the stored record
    When the reader activates the same completion control on the lesson page
    Then the lesson count of pages done matches the stored record

  # Every completed page of the contents carries exactly one completed mark, set apart from its link text.
  # Behaviour: AYB-078
  Scenario: Every completed page of the course contents carries one completed mark
    Given a reader has completed two learning pages of a course in this browser
    When the reader opens the course landing page
    Then the course header counts two pages done
    And the contents link of each completed page carries exactly one completed mark
    And the completed mark sits apart from the link text

  # A lesson inside a sub-folder of the learning track is a course page like any other: its completion key has three
  # segments, and the control stores it.
  # Behaviour: AYB-079
  Scenario: A lesson inside a sub-folder of the learning track can be marked complete
    Given a reader has no saved progress
    And the real corpus has a published lesson inside a sub-folder of a learning track
    When the reader marks that lesson complete and reloads it
    Then that lesson remains marked complete

  # The Learn home's Continue card resumes where the reader was, in the three modes the old card has: course, path, and
  # start. The card's box keeps its size in every mode.
  # Behaviour: AYB-096
  @real-corpus
  Scenario: The Continue card names the course the reader was last in
    Given a reader has completed the first page of a course in this browser
    When the reader opens the Learn home
    Then the Continue card names that course
    And the card's primary control links to the course's next unfinished page

  # Behaviour: AYB-097
  @real-corpus
  Scenario: The Continue card resumes the path the reader was following
    Given a reader has completed the first page of a course opened with its path in this browser
    When the reader opens the Learn home
    Then the Continue card reads "Continue learning" and names that path
    And the card's primary control links to the course's next unfinished page with the path kept in the link

  # Behaviour: AYB-097
  @real-corpus
  Scenario: The Continue card says the core of a finished path is complete and links to the path
    Given a reader has completed every core course of a path opened in this browser
    When the reader opens the Learn home
    Then the Continue card says the reader finished the core of that path
    And the card's primary control links to the path page

  # Behaviour: AYB-098
  Scenario: The Continue card shows the start card when nothing is remembered
    Given a reader has no saved progress
    When the reader opens the Learn home
    Then the Continue card reads "Start learning"
    And the card's primary control links to the career paths

  # Behaviour: AYB-098
  Scenario: The Continue card shows the start card when storage is blocked
    Given the browser refuses storage reads and writes
    When the reader opens the Learn home
    Then the Continue card reads "Start learning"

  # The Indonesian Learn home resumes stored progress too: a course with no Indonesian page falls back to its English
  # lessons and landing, instead of staying in start mode (UWT-02). The real corpus has no Indonesian course lessons,
  # so every course is such a course there; the unit double is the English-only just-enough-python course.
  # Behaviour: AYB-119
  @real-corpus
  Scenario: The Indonesian Learn home resumes the reader's stored course
    Given no fixture is selected
    And a reader has completed the first page of the English-only course in this browser
    When the reader opens the Indonesian Learn home
    Then the Continue card names the English-only course
    And the card's primary control links to the English-only course's next unfinished page

  # A visit records its course, and the path too when the course is opened with one, so the Continue card can resume it.
  # Behaviour: AYB-099
  @real-corpus
  Scenario: Opening a course landing page with its path records the course and the path
    Given a reader has no saved progress
    When the reader opens the course landing page with its path
    Then the stored record names that course as the last course and that path as the last path

  # Behaviour: AYB-099
  @real-corpus
  Scenario: Opening a lesson of a course records the course without a path
    Given a reader has no saved progress
    When the reader opens a lesson of a course without its path
    Then the stored record names that course as the last course and no path

  # The course landing's start control continues the reader's course as the old course header does. Behaviour: AYB-100
  @real-corpus
  Scenario: The course landing start control continues at the next unfinished page
    Given a reader has completed the first page of a course in this browser
    When the reader opens the course landing page
    Then the start control reads "Continue course" and names the next unfinished page
    And the start control links to that page

  # Behaviour: AYB-100
  @real-corpus
  Scenario: The course landing start control reviews a finished course
    Given a reader has completed every page of a course in this browser
    When the reader opens the course landing page
    Then the start control reads "Review course"
    And the start control links to the first page of the course

  # The course landing status word carries the icon the old status label carries, and the icon changes with the word as
  # progress changes: a circle for not started, a dashed circle for in progress, a circle with a check for done (P8T-23,
  # DWT-013).
  # Behaviour: AYB-115
  @real-corpus
  Scenario Outline: The course landing status shows the icon of its state
    Given <setup>
    When the reader opens the course landing page
    Then the course status reads "<word>" and shows the <icon> icon

    Examples:
      | setup                                                              | word        | icon          |
      | a reader has no saved progress                                     | Not started | circle        |
      | a reader has completed the first page of a course in this browser | In progress | dashed circle |
      | a reader has completed every page of a course in this browser     | Done        | check circle  |
