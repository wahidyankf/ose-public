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
