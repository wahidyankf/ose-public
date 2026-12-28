defmodule OseWeb.MixProject do
  use Mix.Project

  def project do
    [
      app: :ose_web,
      version: "0.1.0",
      elixir: "== 1.20.5",
      elixirc_paths: elixirc_paths(Mix.env()),
      test_ignore_filters: [
        ~r/test\/support/,
        # ExBdd step definitions are loaded by the behaviour drivers, not run as test files.
        ~r/behaviour\/steps\//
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
      # earmark has no patched release; the reason and the follow-up are in
      # docs/reference/security-waivers.md.
      hex: [ignore_advisories: ["EEF-CVE-2026-48591"]],
      # Dialyzer runs in the test environment so that test support modules are
      # analysed with the production code. Both warning flags are the strict
      # union: unmatched returns and unhandled error returns are findings.
      dialyzer: [
        plt_add_apps: [:mix, :ex_unit],
        flags: [:unmatched_returns, :error_handling]
      ],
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
      {:phoenix, "== 1.8.18"},
      {:phoenix_live_view, "== 1.2.18"},
      {:bandit, "== 1.15.0"},
      {:jason, "== 1.4.5"},
      {:absinthe, "== 1.14.2"},
      {:absinthe_plug, "== 1.6.1"},
      {:earmark, "== 1.4.50"},
      {:yaml_elixir, "== 2.13.0"},
      # Pinned to the exact boundary release this hexagonal layout is verified with.
      {:boundary, "== 0.11.0", runtime: false},
      {:credo, "== 1.7.19", only: [:dev, :test], runtime: false},
      {:lazy_html, "== 0.1.16", only: :test},
      # ExBdd runs the Gherkin scenarios under specs/ at the unit and integration levels. Pinned to the tag that
      # the other ose-projects repositories use; GitHub is the only source, so the lock records a git revision.
      {:ex_bdd, github: "wahidyankf/ex-bdd", tag: "v0.1.0", only: :test},
      # The unit static-assets steps check the content type the static plug would send. plug already brings this exact
      # locked release at runtime, so declaring it adds no new package.
      {:mime, "== 2.0.7"},
      # Dialyzer, the static security scan, and the advisory audit behind `mix deps.audit`. Each is pinned
      # exactly; erlex is dialyxir's only dependency and is pinned here so the lock cannot float past it.
      {:dialyxir, "== 1.4.9", only: [:dev, :test], runtime: false},
      {:erlex, "== 0.2.9", only: [:dev, :test], runtime: false},
      {:mix_audit, "== 2.1.5", only: [:dev, :test], runtime: false},
      {:sobelow, "== 0.16.0", only: [:dev, :test], runtime: false}
    ]
  end
end
