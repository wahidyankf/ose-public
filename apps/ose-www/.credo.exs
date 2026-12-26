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
          {Credo.Check.Warning.MixEnv, []},
          # Every opt-in check Credo 1.7.19 ships, enabled so the strict run covers the full set. The three
          # entries with parameters follow the list; the disabled ones are named with their reasons below.
          {Credo.Check.Consistency.MultiAliasImportRequireUse, []},
          {Credo.Check.Consistency.UnusedVariableNames, []},
          {Credo.Check.Design.DuplicatedCode, []},
          {Credo.Check.Design.SkipTestWithoutComment, []},
          {Credo.Check.Readability.AliasAs, []},
          {Credo.Check.Readability.BlockPipe, []},
          {Credo.Check.Readability.ImplTrue, []},
          {Credo.Check.Readability.MultiAlias, []},
          {Credo.Check.Readability.NestedFunctionCalls, []},
          {Credo.Check.Readability.OneArityFunctionInPipe, []},
          {Credo.Check.Readability.OnePipePerLine, []},
          {Credo.Check.Readability.SeparateAliasRequire, []},
          {Credo.Check.Readability.SingleFunctionToBlockPipe, []},
          {Credo.Check.Readability.SinglePipe, []},
          {Credo.Check.Readability.StrictModuleLayout, []},
          {Credo.Check.Readability.WithCustomTaggedTuple, []},
          {Credo.Check.Refactor.ABCSize, []},
          {Credo.Check.Refactor.AppendSingleItem, []},
          {Credo.Check.Refactor.DoubleBooleanNegation, []},
          {Credo.Check.Refactor.FilterReject, []},
          {Credo.Check.Refactor.IoPuts, []},
          {Credo.Check.Refactor.MapMap, []},
          {Credo.Check.Refactor.NegatedIsNil, []},
          {Credo.Check.Refactor.PassAsyncInTestCases, []},
          {Credo.Check.Refactor.PipeChainStart, []},
          {Credo.Check.Refactor.RejectFilter, []},
          {Credo.Check.Refactor.UtcNowTruncate, []},
          {Credo.Check.Refactor.VariableRebinding, []},
          {Credo.Check.Warning.MapGetUnsafePass, []},
          # Scoped to the project's own modules. Without it the check also counts every framework module a
          # Phoenix shell module (endpoint, router, web macros) references; the threshold stays at its default of 10.
          {Credo.Check.Refactor.ModuleDependencies, [dependency_namespaces: ["OseWeb"]]}
        ],
        # Disabled on purpose, each with its reason:
        #   Credo.Check.Refactor.CondInsteadOfIfElse: mutually exclusive with Credo.Check.Refactor.CondStatements,
        #     which is enabled by default and recommends the opposite; only one of the pair can be on.
        #   Credo.Check.Warning.LazyLogging: applies only to Elixir below 1.7.0; Credo skips it on Elixir 1.20.5.
        #   Credo.Check.Refactor.MapInto: applies only to Elixir below 1.8.0; Credo skips it on Elixir 1.20.5.
        #   Credo.Check.Refactor.CaseTrivialMatches: deprecated by Credo, which warns it may do more harm than good.
        #   Credo.Check.Warning.UnusedOperation: needs a per-project module list; the nine Unused*Operation checks
        #     for the standard library modules are enabled by default and stay on.
        disabled: [
          {Credo.Check.Refactor.CondInsteadOfIfElse, false},
          {Credo.Check.Warning.LazyLogging, false},
          {Credo.Check.Refactor.MapInto, false},
          {Credo.Check.Refactor.CaseTrivialMatches, false},
          {Credo.Check.Warning.UnusedOperation, false}
        ]
      }
    }
  ]
}
