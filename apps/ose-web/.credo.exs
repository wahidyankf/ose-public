%{
  configs: [
    %{
      name: "default",
      files: %{included: ["config/", "lib/", "test/"]},
      # `extra:` adds to Credo's full default check set. `enabled:` would replace the
      # defaults and run only the listed checks, so it is not used here.
      checks: %{
        extra: [
          # Gherkin binding lines (`# @scenario <path>: <name>`) are verbatim
          # scenario references the static coverage check requires; they stay
          # long in test files. Production code keeps the default width.
          {Credo.Check.Readability.MaxLineLength,
           files: %{excluded: ["test/unit/", "test/integration/", "test/support/"]}},
          # The strict union for Elixir: every public function carries a spec,
          # atoms are never built from input, the environment is read at run time,
          # and Mix is never called from application code.
          {Credo.Check.Readability.Specs, []},
          {Credo.Check.Warning.UnsafeToAtom, []},
          {Credo.Check.Warning.LeakyEnvironment, []},
          {Credo.Check.Warning.MixEnv, []}
        ]
      }
    }
  ]
}
