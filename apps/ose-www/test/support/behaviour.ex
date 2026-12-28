defmodule OseWeb.Test.Behaviour do
  @moduledoc """
  Runs the Gherkin scenarios that one test level binds, through ExBdd.

  A level's driver file calls `compile_level!/2`. The driver's `# @scenario` comments name the bindings: the
  scenarios it runs are exactly the ones that those comments name, so a binding and the scenario it runs can never
  drift apart. Each feature is compiled with only its bound scenarios, because a scenario another level binds (for
  example in a TypeScript or Playwright suite) has no step definition at this level.

  Step definitions for a level live beside its driver, under `behaviour/steps/`: `common_steps.exs` for the steps
  every feature shares, and one `<feature>_steps.exs` per feature. A feature runs only its own registry, so two
  features can use the same wording with different meanings.
  """

  # Paths are relative to the mix project root (apps/ose-www), where mix test runs.
  @repository_root "../.."
  @binding ~r/^\s*#\s*@scenario\s+(specs\/\S+?\.feature):[ \t]*(.+?)[ \t]*$/m

  @doc """
  Compiles every feature the driver binds, with only the scenarios it binds, into ExBdd test modules.
  """
  @spec compile_level!(String.t(), String.t()) :: [module()]
  def compile_level!(level, driver_file) when is_binary(level) and is_binary(driver_file) do
    bindings = bindings(File.read!(driver_file))
    steps_dir = Path.join([Path.dirname(driver_file), "behaviour", "steps"])

    if bindings == %{} do
      raise ArgumentError,
            "#{driver_file} binds no scenario: a \"#{level}\" driver must name at least one"
    end

    Enum.flat_map(bindings, fn {feature_path, names} ->
      compile_feature!(level, feature_path, names, steps_dir)
    end)
  end

  defp bindings(text) do
    @binding
    |> Regex.scan(text, capture: :all_but_first)
    |> Enum.reduce(%{}, fn [feature, name], acc ->
      Map.update(acc, feature, MapSet.new([name]), &MapSet.put(&1, name))
    end)
  end

  defp compile_feature!(level, feature_path, names, steps_dir) do
    # Each feature runs the steps common to its level plus its own step file, so one step text can mean one thing per
    # feature even when two features use the same wording.
    slug =
      feature_path
      |> Path.basename(".feature")
      |> String.replace("-", "_")

    discovery =
      ExBdd.Discovery.discover(
        features: [Path.join(@repository_root, feature_path)],
        steps: [
          Path.join(steps_dir, "common_steps.exs"),
          Path.join(steps_dir, slug <> "_steps.exs")
        ],
        support: []
      )

    [feature] = discovery.features
    selected = Enum.filter(feature.scenarios, &MapSet.member?(names, &1.name))

    missing =
      names
      |> MapSet.difference(MapSet.new(selected, & &1.name))
      |> Enum.sort()

    if missing != [] do
      raise ArgumentError,
            "#{feature_path} has no scenario named #{inspect(missing)}; a binding names a scenario that does not exist"
    end

    # ExBdd names each generated module after the feature's file path. The level leads the path so the unit and
    # integration modules for one feature can coexist in one VM, and the path is repository-relative, not "../..".
    named = Map.put(%{feature | scenarios: selected}, :file, Path.join(level, feature_path))

    # compile_discovery!/2 takes a DiscoveryResult, whose feature type has no :file key, so Dialyzer rejects the call.
    # compile_feature!/4 takes the feature as a map and is documented as the entry point for one feature. The reset
    # mirrors what compile_discovery!/2 did for each feature, and the pickle ids still start from zero per feature.
    _ = ExBdd.RunCoordinator.ensure_started()
    [ExBdd.Compiler.compile_feature!(named, discovery.step_registry, discovery.hook_modules)]
  end
end
