defmodule OseWeb.ArchitectureTest do
  @moduledoc """
  Layering rules for `apps/ose-www`, enforced on the source text.

  Boundary checks the compile-time edges. This test reads every production file
  under `lib/`, resolves each module reference (aliases, structs, specs, boundary
  declarations, and remote calls included), and fails on a reference the layer
  may not make. It keeps the web namespace on the context facades, and keeps the
  domain and port code free of input and output and of the clock.
  """

  use ExUnit.Case, async: true

  @lib Path.expand("../../lib", __DIR__)
  @lib_glob Path.join(@lib, "**/*.ex")
  @app Path.expand("../..", __DIR__)
  @unit_glob Path.join(@app, "test/unit/**/*.exs")
  @contexts ~w(Content Search SiteMeta)
  @context_dirs %{"content" => "Content", "search" => "Search", "site_meta" => "SiteMeta"}
  @part_dirs %{"domain" => :domain, "ports" => :ports, "adapters" => :adapters}
  @part_names %{"Domain" => :domain, "Ports" => :ports, "Adapters" => :adapters}
  @io_modules ~w(File System Application IO Logger Process Req Finch)
  @io_erlang ~w(persistent_term ets httpc os rand file inet gen_tcp ssl)
  @clock_calls ~w(DateTime.utc_now NaiveDateTime.utc_now Date.utc_today Time.utc_now)
  # Top-level files that are not under a layered directory. Each is named, so a new
  # top-level file is unclassified until it is listed here.
  @web_files ~w(ose_web_web.ex)
  @shell_files ~w(ose_web.ex ose_web/application.ex ose_web/runtime_settings.ex)

  test "production code keeps every layer to the references it may make" do
    violations =
      for file <- Path.wildcard(@lib_glob),
          violation <- violations(file, File.read!(file)),
          do: violation

    assert violations == [], "layer rule violations:\n" <> Enum.join(violations, "\n")
  end

  describe "the rules themselves" do
    test "a web module that names an adapter is a violation" do
      source = """
      defmodule OseWebWeb.Probe do
        alias OseWeb.Content.Adapters.FileStore
        def load, do: FileStore.new()
      end
      """

      violations = violations("lib/ose_web_web/probe.ex", source)
      assert Enum.any?(violations, &(&1 =~ "OseWeb.Content.Adapters.FileStore"))
    end

    test "a web spec that names a port type is a violation" do
      source = """
      defmodule OseWebWeb.Probe do
        @spec read(OseWeb.Content.Ports.Store.handle()) :: :ok
        def read(_handle), do: :ok
      end
      """

      assert [_] = violations("lib/ose_web_web/probe.ex", source)
    end

    test "a web module that uses a context facade is allowed" do
      source = """
      defmodule OseWebWeb.Probe do
        alias OseWeb.Content
        def page(slug), do: Content.get_page(slug)
      end
      """

      assert violations("lib/ose_web_web/probe.ex", source) == []
    end

    test "a domain module that reads the clock or the environment is a violation" do
      source = """
      defmodule OseWeb.Content.Domain.Probe do
        def now, do: DateTime.utc_now()
        def flag, do: System.get_env("OSE_WEB_SHOW_DRAFTS")
      end
      """

      assert [_, _] = violations("lib/ose_web/content/domain/probe.ex", source)
    end

    test "a domain module that calls another context is a violation" do
      source = """
      defmodule OseWeb.Search.Domain.Probe do
        def pages, do: OseWeb.Content.list_updates()
      end
      """

      assert [_] = violations("lib/ose_web/search/domain/probe.ex", source)
    end

    test "an adapter may use its own port and domain but not the application facade of its own context" do
      own_port =
        "defmodule OseWeb.Content.Adapters.Probe do\n  @behaviour OseWeb.Content.Ports.Store\n  alias OseWeb.Content.Domain.Page\nend\n"

      own_facade =
        "defmodule OseWeb.Content.Adapters.Probe do\n  def x, do: OseWeb.Content.list_updates()\nend\n"

      assert violations("lib/ose_web/content/adapters/probe.ex", own_port) == []
      assert [_] = violations("lib/ose_web/content/adapters/probe.ex", own_facade)
    end

    test "a production file outside every layer is unclassified, not a free-for-all shell" do
      source = "defmodule OseWeb.Newsletter.Domain.X do\nend\n"

      assert [message] = violations("lib/ose_web/newsletter/domain/x.ex", source)
      assert message =~ "unclassified"
    end

    test "a context directory with an unknown part is unclassified" do
      source = "defmodule OseWeb.Content.Widgets.X do\nend\n"

      assert [_] = violations("lib/ose_web/content/widgets/x.ex", source)
    end

    test "only the named composition files may reference any layer" do
      source = "defmodule OseWeb.Application do\n  alias OseWeb.Content.Adapters.FileStore\nend\n"

      assert violations("lib/ose_web/application.ex", source) == []
    end
  end

  @doc false
  @spec violations(String.t(), String.t()) :: [String.t()]
  def violations(path, source) do
    case layer_of(path) do
      :unclassified ->
        [
          "#{relative(path)}: unclassified production file; add it to a layer in layering_test.exs"
        ]

      from ->
        ast = Code.string_to_quoted!(source, file: path)
        aliases = alias_map(ast)

        ast
        |> references(aliases)
        |> Enum.flat_map(fn {kind, name, line} ->
          check(from, kind, name, relative(path), line)
        end)
    end
  end

  defp relative(path), do: Path.relative_to(path, @app)

  # Fixture paths name a file as "lib/...", production paths are absolute.
  defp lib_relative("lib/" <> rest), do: rest
  defp lib_relative(path), do: Path.relative_to(path, @lib)

  defp check(from, :call, name, path, line) do
    if name in @clock_calls and pure?(from),
      do: [message(path, line, from, name)],
      else: []
  end

  defp check(from, :module, name, path, line) do
    case classify(name) do
      :external ->
        if pure?(from) and io_module?(name),
          do: [message(path, line, from, name)],
          else: []

      target ->
        if allowed?(from, target), do: [], else: [message(path, line, from, name)]
    end
  end

  defp message(path, line, from, name) do
    "#{path}:#{line || "?"} #{inspect(from)} must not reference #{name}"
  end

  defp pure?({kind, _}), do: kind in [:domain, :ports]

  defp io_module?(":" <> erlang), do: erlang in @io_erlang
  defp io_module?(name), do: hd(String.split(name, ".")) in @io_modules

  # A layer may reference its own parts, the context facades (web and sibling
  # contexts), and third-party code. Everything else is a violation.
  defp allowed?({:web, _}, {:web, _}), do: true
  defp allowed?({:web, _}, {:application, _}), do: true
  defp allowed?({:shell, _}, _), do: true
  defp allowed?({:application, _}, {:application, _}), do: true
  defp allowed?({:application, ctx}, {kind, ctx}) when kind in [:domain, :ports], do: true
  defp allowed?({:ports, ctx}, {kind, ctx}) when kind in [:domain, :ports], do: true
  defp allowed?({:domain, ctx}, {:domain, ctx}), do: true
  defp allowed?({:adapters, ctx}, {kind, ctx}) when kind in [:domain, :ports, :adapters], do: true
  defp allowed?({:adapters, ctx}, {:application, other}) when other != ctx, do: true
  defp allowed?(_, _), do: false

  # A production file is in a layer or it is unclassified, which fails the test.
  # The shell is a named list of composition files, never a fallback.
  defp layer_of(path) do
    rel = lib_relative(path)

    cond do
      rel in @shell_files -> {:shell, nil}
      rel in @web_files -> {:web, nil}
      true -> layered(Path.split(rel))
    end
  end

  defp layered(["ose_web_web" | _]), do: {:web, nil}

  defp layered(["ose_web", file]) do
    case Map.fetch(@context_dirs, Path.rootname(file)) do
      {:ok, ctx} -> {:application, ctx}
      :error -> :unclassified
    end
  end

  defp layered(["ose_web", dir, part | _]) do
    with {:ok, ctx} <- Map.fetch(@context_dirs, dir),
         {:ok, kind} <- Map.fetch(@part_dirs, Path.rootname(part)) do
      {kind, ctx}
    else
      :error -> :unclassified
    end
  end

  defp layered(_), do: :unclassified

  defp classify(name) do
    case String.split(name, ".") do
      ["OseWebWeb" | _] ->
        {:web, nil}

      ["OseWeb", "Test" | _] ->
        {:test, nil}

      ["OseWeb", ctx] when ctx in @contexts ->
        {:application, ctx}

      ["OseWeb", ctx, part | _] when ctx in @contexts and is_map_key(@part_names, part) ->
        {Map.fetch!(@part_names, part), ctx}

      ["OseWeb" | _] ->
        {:shell, nil}

      _ ->
        :external
    end
  end

  defp references(ast, aliases) do
    {_, refs} = Macro.prewalk(ast, [], &collect_reference(&1, &2, aliases))

    refs
  end

  defp collect_reference({:__aliases__, meta, parts} = node, acc, aliases) when is_list(parts) do
    if Enum.all?(parts, &is_atom/1),
      do: {node, [{:module, resolve(parts, aliases), meta[:line]} | acc]},
      else: {node, acc}
  end

  defp collect_reference({{:., meta, [mod, fun]}, _, _} = node, acc, _)
       when is_atom(mod) and is_atom(fun) do
    {node, [{:module, ":" <> Atom.to_string(mod), meta[:line]} | acc]}
  end

  defp collect_reference({{:., meta, [{:__aliases__, _, parts}, fun]}, _, _} = node, acc, aliases)
       when is_atom(fun) and is_list(parts) do
    if Enum.all?(parts, &is_atom/1),
      do:
        {node,
         [{:call, resolve(parts, aliases) <> "." <> Atom.to_string(fun), meta[:line]} | acc]},
      else: {node, acc}
  end

  defp collect_reference(node, acc, _), do: {node, acc}

  defp alias_map(ast) do
    {_, map} =
      Macro.prewalk(ast, %{}, fn
        {:alias, _, [{:__aliases__, _, parts} | opts]} = node, acc when is_list(parts) ->
          {node, Map.put(acc, alias_name(parts, opts), parts)}

        {:alias, _, [{{:., _, [{:__aliases__, _, base}, :{}]}, _, subs}]} = node, acc ->
          acc =
            Enum.reduce(subs, acc, fn {:__aliases__, _, sub}, map ->
              Map.put(map, List.last(sub), base ++ sub)
            end)

          {node, acc}

        node, acc ->
          {node, acc}
      end)

    map
  end

  defp alias_name(_, [[as: {:__aliases__, _, [name]}]]), do: name
  defp alias_name(parts, _), do: List.last(parts)

  defp resolve([head | tail] = parts, aliases) do
    case Map.fetch(aliases, head) do
      {:ok, full} -> Enum.map_join(full ++ tail, ".", &Atom.to_string/1)
      :error -> Enum.map_join(parts, ".", &Atom.to_string/1)
    end
  end

  # The unit layer proves logic without the environment, the filesystem, the
  # clock, timers, randomness, or the network. Each waiver names one file and one
  # call, and says why the call stays. A waiver that stops matching fails the test,
  # so a waiver cannot outlive the code it excuses.
  @hermetic_calls ~w(
    System.get_env System.fetch_env System.fetch_env! System.put_env System.delete_env
    System.os_time System.monotonic_time System.system_time
    File.read File.read! File.write File.write! File.ls File.ls! File.regular?
    DateTime.utc_now NaiveDateTime.utc_now Date.utc_today Time.utc_now
    Process.sleep Enum.random Application.get_env Application.put_env Application.delete_env
    File.exists? File.rm_rf! File.stream! System.cmd System.tmp_dir!
  )
  @hermetic_modules ~w(:rand :httpc :timer :os)

  @hermetic_waivers %{
    "test/unit/defaults_test.exs" => [
      {"System.delete_env", "clears the variables so the defaults apply; restores them on exit"},
      {"Application.delete_env",
       "removes a configured value that was unset before the case; restores it on exit"},
      {"Application.get_env", "saves the configured doubles so they can be restored on exit"},
      {"Application.put_env",
       "swaps in in-memory doubles for the configured store, then restores them"}
    ],
    "test/unit/adapter_shaping_test.exs" => [
      {"Application.get_env", "saves the configured doubles so they can be restored on exit"},
      {"Application.delete_env",
       "removes a configured value that was unset before the case; restores it on exit"},
      {"Application.put_env",
       "swaps in in-memory doubles for the configured store, then restores them"}
    ],
    "test/unit/content_pages_test.exs" => [
      {"Application.get_env", "saves the configured store so it can be restored on exit"},
      {"Application.delete_env",
       "removes a configured value that was unset before the case; restores it on exit"},
      {"Application.put_env", "swaps in an in-memory store double for the configured store"}
    ],
    "test/unit/theme_assets_test.exs" => [
      {"File.read!", "asserts the bytes of the shipped static assets; it only reads them"}
    ]
  }

  test "unit tests stay hermetic, except for the reasoned waivers" do
    unit = Path.wildcard(@unit_glob)

    found =
      for file <- unit,
          {name, line} <- hermetic_uses(file, File.read!(file)) do
        {relative(file), name, line}
      end

    unwaived =
      for {path, name, line} <- found,
          not waived?(path, name),
          do: "#{path}:#{line || "?"} uses #{name}"

    stale =
      for {path, waivers} <- @hermetic_waivers,
          {name, _} <- waivers,
          not Enum.any?(found, fn {p, n, _} -> p == path and n == name end),
          do: "#{path} waives #{name} but no longer uses it"

    assert unwaived == [], "hermetic violations:\n" <> Enum.join(unwaived, "\n")
    assert stale == [], "stale hermetic waivers:\n" <> Enum.join(stale, "\n")
  end

  @doc false
  @spec hermetic_uses(String.t(), String.t()) :: [{String.t(), pos_integer() | nil}]
  def hermetic_uses(path, source) do
    ast = Code.string_to_quoted!(source, file: path)
    aliases = alias_map(ast)

    for {kind, name, line} <- references(ast, aliases),
        banned?(kind, name),
        do: {name, line}
  end

  defp banned?(:call, name), do: name in @hermetic_calls
  defp banned?(:module, name), do: name in @hermetic_modules
  defp banned?(_, _), do: false

  defp waived?(path, name) do
    @hermetic_waivers
    |> Map.get(path, [])
    |> Enum.any?(fn {waived, _} -> waived == name end)
  end

  describe "self-check" do
    test "every production file has a layer" do
      unclassified =
        for file <- Path.wildcard(@lib_glob),
            layer_of(file) == :unclassified,
            do: relative(file)

      assert unclassified == [], "unclassified production files: #{Enum.join(unclassified, ", ")}"
    end
  end
end
