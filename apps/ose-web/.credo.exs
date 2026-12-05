%{
  configs: [
    %{
      name: "default",
      files: %{included: ["config/", "lib/", "test/"]},
      checks: %{
        enabled: [
          # Gherkin binding lines (`# @scenario <path>: <name>`) are verbatim
          # scenario references the static coverage check requires; they stay
          # long in test files. Production code keeps the default width.
          {Credo.Check.Readability.MaxLineLength,
           files: %{excluded: ["test/unit/", "test/integration/", "test/support/"]}}
        ]
      }
    }
  ]
}
