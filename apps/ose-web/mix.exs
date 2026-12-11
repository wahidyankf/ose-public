defmodule OseWeb.MixProject do
  use Mix.Project

  def project do
    [
      app: :ose_web,
      version: "0.1.0",
      elixir: "~> 1.18",
      elixirc_paths: elixirc_paths(Mix.env()),
      test_ignore_filters: [
        ~r/test\/support/
      ],
      # Only the unit layer carries a coverage threshold. `test:integration`
      # still exercises the file adapter and the LiveViews, but its result is
      # a pass or fail, not a measured denominator.
      test_coverage: [
        output: "cover/unit",
        summary: [threshold: 99],
        ignore_modules: [
          # Macro-generated or static markup with no branching logic.
          OseWebWeb.Endpoint,
          OseWebWeb.Router,
          OseWebWeb.Layouts,
          # Test scaffolding: doubles and fixtures, never production code.
          ~r/^OseWeb\.Test\./
        ]
      ],
      start_permanent: Mix.env() == :prod,
      deps: deps(),
      compilers: [:boundary] ++ Mix.compilers(),
      # No external application is restrained: listing an app here would turn
      # it into a boundary only listed deps may call, and external modules
      # cannot be listed as deps. Intra-application layering is enforced by
      # the context boundaries instead.
      boundary: [
        default: [
          check: [apps: []]
        ]
      ],
      listeners: [Phoenix.CodeReloader],
      # The production artifact: `MIX_ENV=prod mix release` writes
      # _build/prod/rel/ose_web, which bin/ose_web starts with `start` or `daemon`.
      releases: [
        ose_web: [
          include_executables_for: [:unix],
          applications: [runtime_tools: :permanent]
        ]
      ]
    ]
  end

  def application do
    [
      mod: {OseWeb.Application, []},
      extra_applications: [:logger, :runtime_tools]
    ]
  end

  defp elixirc_paths(:test), do: ["lib", "test/support"]
  defp elixirc_paths(_), do: ["lib"]

  defp deps do
    [
      {:phoenix, "~> 1.8"},
      {:phoenix_live_view, "~> 1.2"},
      {:bandit, "~> 1.5"},
      {:jason, "~> 1.4"},
      {:absinthe, "~> 1.12"},
      {:absinthe_plug, "~> 1.5"},
      {:earmark, "~> 1.4"},
      {:yaml_elixir, "~> 2.9"},
      # Pinned to the exact boundary release the reference architectures
      # (beaver-nest bnest-app, finregtech) prove this hexagonal layout with.
      {:boundary, "== 0.11.0", runtime: false},
      {:credo, "~> 1.7", only: [:dev, :test], runtime: false},
      {:lazy_html, ">= 0.1.0", only: :test}
    ]
  end
end
