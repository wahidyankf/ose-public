Feature: AI model benchmark comparison

  As a reader comparing AI models
  I want the existing benchmark results and shareable filters
  So that I can compare the same evidence in either implementation

  Background:
    Given the app is running

  # Behaviour: AYB-024
  Scenario: Benchmark figures and ordering match the published reference results
    Given the current shared benchmark data and an established calculation vector
    When the reader applies that vector's filters and comparison options
    Then the displayed figures, consensus ordering, and value results match the vector

  # Behaviour: AYB-024
  # Ported from the old app's consensus-tier scenarios (AYW-053): a model sits in the tier it holds on the most
  # benchmarks, and the page states that rule.
  Scenario: Each rated model shows its consensus tier and its agreeing count
    Given the full benchmark roster is loaded
    When the reader opens the AI benchmark page without filters
    Then every rated tier section states that its models hold that tier on the most benchmarks
    And every rated model row shows its consensus count in text as agreeing benchmarks out of all benchmarks

  # Behaviour: AYB-024
  Scenario: A model whose benchmarks split below half has no consensus tier
    Given the roster holds a model whose benchmarks do not agree on one tier
    When the reader opens the AI benchmark page without filters
    Then that model is listed inside the closed "No consensus" disclosure
    And that model appears in no tier section
    And the insufficient-data disclosure does not list it

  # Behaviour: AYB-024
  Scenario: A model with fewer than two scored benchmarks is listed as insufficient data
    Given the roster holds a model scored on fewer than two benchmarks
    When the reader opens the AI benchmark page without filters
    Then that model is listed inside the closed insufficient-data disclosure
    And that model shows no consensus count

  # Behaviour: AYB-024
  Scenario: The methodology states the consensus rule and that no composite score is computed
    Given the AI benchmark page is open
    When the reader opens the methodology section
    Then it states that a model's consensus tier is the tier it holds on the most benchmarks
    And it states that a tie goes to the highest tied tier
    And it states that a tier needs at least half of the model's tiered benchmarks to agree
    And it states that no average or composite score is computed
    And it states that a model below half has no consensus tier
    And it states that inside a tier, models are ordered by how many benchmarks agree, then by how many benchmarks rated the model

  # Behaviour: AYB-024
  # The methodology names the five score basis options (the consensus tiers and the four benchmarks), as the old copy does.
  Scenario: The methodology names the five score basis options
    Given the AI benchmark page is open
    When the reader opens the methodology section
    Then it states that the score basis is the consensus tiers or one benchmark at a time
    And it names the consensus tiers and the four benchmarks as the score basis options

  # Behaviour: AYB-024
  # The methodology carries the old paragraphs after the no-average line: raw scores, unranked models, the per-benchmark tiers,
  # and the benchmark anchor list, as the old copy does.
  Scenario: The methodology carries the raw-score, unranked, tier, and anchor paragraphs
    Given the AI benchmark page is open
    When the reader opens the methodology section
    Then it states that a per-benchmark view shows raw operator figures with no normalization or weighting
    And it states that models without a scored figure on the chosen benchmark are unranked
    And it states that per-benchmark tiers compare raw scores on that benchmark only
    And it lists the tier anchors of each benchmark with their scores

  # Behaviour: AYB-024
  # Behaviour: AYB-051
  Scenario: A benchmark URL restores all supported filter state
    Given a benchmark URL encodes supported comparison options
    When a reader opens that URL
    Then every supported option reflects the encoded state
    And copying the current URL preserves that state for a new visit

  # Behaviour: AYB-051
  Scenario: Invalid benchmark URL values fall back to the default filters
    Given a benchmark URL contains invalid or unknown filter values
    When a reader opens that URL
    Then the tool uses the existing codec's valid defaults for those values
    And the comparison remains usable without an error

  # Behaviour: AYB-051
  Scenario: Benchmark results show their sources, dates, notes, and methodology
    Given the benchmark data has been extracted into shared JSON
    When either implementation reads the data and generates its reference results
    Then model figures, prices, ordering policies, and reference results remain unchanged
    And the source links, source dates, notes, and methodology remain available

  # Behaviour: AYB-051
  Scenario: A benchmark filter with no matches shows an empty result
    Given a supported filter combination matches no model
    When the reader applies that combination
    Then the tool shows an intentional no-results state
    And the reader can change or reset the filters

  # Behaviour: AYB-024
  # Ported from the old app's score-basis scenarios (AYW-055): the score basis defaults to the consensus tiers and
  # offers the four benchmarks by name.
  Scenario: The score basis defaults to the consensus tiers and offers the four benchmarks
    Given the full benchmark roster is loaded
    When the reader opens the AI benchmark page without filters
    Then the score basis control shows "Consensus tiers"
    And the score basis control offers the four benchmarks by name

  # Behaviour: AYB-024
  Scenario: Naming a benchmark ranks the models by their raw score on it
    Given the full benchmark roster is loaded
    When the reader chooses "Terminal-Bench" as the score basis
    Then the ranking names "Terminal-Bench" in its heading
    And every ranked model shows its raw "Terminal-Bench" score
    And the ranked models run from the highest raw score to the lowest

  # Behaviour: AYB-024
  Scenario: Per-benchmark tier sections name their anchor and floor
    Given the full benchmark roster is loaded
    When the reader chooses "Terminal-Bench" as the score basis
    Then the ultra, planning, and execution sections each name their anchor model
    And each of those sections states its floor as a raw "Terminal-Bench" score
    And the fast section states that it holds models below the "Terminal-Bench" execution floor

  # Behaviour: AYB-024
  Scenario: Models without a scored figure on the chosen benchmark are listed as unranked
    Given the full benchmark roster is loaded
    When the reader chooses "FrontierCode-AA" as the score basis
    Then the models with no scored "FrontierCode-AA" figure are listed inside the closed unranked disclosure
    And the ranked models are not listed inside that disclosure

  # Behaviour: AYB-024
  Scenario: The tier filter under a score basis uses that benchmark's own tier
    Given the full benchmark roster is loaded
    When the reader chooses "Terminal-Bench" as the score basis
    And the reader chooses the "ultra" tier filter
    Then every listed model holds the "ultra" tier on "Terminal-Bench"

  # Behaviour: AYB-051
  Scenario: The score basis is kept in the URL and resets with the other filters
    Given the full benchmark roster is loaded
    When the reader chooses "Terminal-Bench" as the score basis
    Then the URL carries the "Terminal-Bench" score basis
    And reloading that URL shows the same per-benchmark ranking
    When the reader resets the filters
    Then the score basis control shows "Consensus tiers"

  # Behaviour: AYB-024
  # The Indonesian table reads each model note in Indonesian, as the old page does; English notes stay English on the English page.
  Scenario: The Indonesian table reads the model notes in Indonesian
    Given the full benchmark roster is loaded
    When the reader opens the Indonesian AI benchmark page without filters
    Then the table shows the model note "Dirilis terbatas di Codex; cek paket Anda."
    And the table does not show the model note "Limited rollout in Codex; check your plan."

  # A filter change swaps the results in place. The control the reader changed keeps the keyboard focus, and the count of
  # models shown stays in a polite live region after the swap (P8T-08, EWT-08, UWT-007).
  # Behaviour: AYB-081
  Scenario: A benchmark filter keeps the keyboard focus and states the count politely after its results swap
    Given the full benchmark roster is loaded
    When the reader changes the tier filter with the keyboard
    Then the tier filter keeps the keyboard focus
    And the count of models shown is in a polite live region

  # The reset control is a real control only once a filter is set. With no filter it is shown disabled, as the old
  # button is, and it does nothing (P8T-18, DWT-007 c).
  # Behaviour: AYB-091
  Scenario: The reset control looks disabled while no filter is set
    Given the full benchmark roster is loaded
    When the reader opens the AI benchmark page without filters
    Then the reset filters control is shown disabled
    When the reader chooses the "ultra" tier filter
    Then the reset filters control is enabled

  # Each tier heading carries a colour dot before its name, and each limited-access chip has a dashed border, as the old
  # page draws them (P8T-18, DWT-007 d and f).
  # Behaviour: AYB-092
  Scenario: Each tier heading shows its colour dot and each limited-access chip is dashed
    Given the full benchmark roster is loaded
    When the reader opens the AI benchmark page without filters
    Then each tier heading shows a colour dot before its tier name
    And each limited-access chip has a dashed border

  Scenario: Each rated model's consensus bar is as long as its agreeing share of its benchmarks
    Given the full benchmark roster is loaded
    When the reader opens the AI benchmark page without filters
    Then each rated model's consensus bar is as long as its agreeing count out of the four benchmarks

  Scenario Outline: Resetting one control removes only its own parameter from the URL
    Given the benchmark URL carries "<query>"
    When the reader resets the "<control>" control to its default
    Then the URL no longer carries the "<parameter>" parameter
    And the URL still carries "<kept>"

    Examples:
      | query                               | control     | parameter | kept                     |
      | tier=ultra&benchmark=terminal-bench | tier filter | tier      | benchmark=terminal-bench |
      | tier=ultra&benchmark=terminal-bench | score basis | benchmark | tier=ultra               |
