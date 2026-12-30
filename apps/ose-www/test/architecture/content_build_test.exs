defmodule OseWeb.ContentBuildArchitectureTest do
  @moduledoc """
  Architecture proof for the content source: the site content is read only while the build compiles. Only the build-time
  snapshot may touch a file or run a command. Every other production module is checked by its syntax tree for static
  references to the ways Elixir and Erlang open, read, list, or run files and commands: calls, references, aliases,
  imports, captures, structs, and apply. A reference that exists only at run time, such as a module held in a variable,
  is outside what a syntax check sees. So are dependencies that read their own files, such as Plug.Static serving
  priv/static.
  """

  use ExUnit.Case, async: true

  @root Path.expand("../..", __DIR__)
  @lib Path.join(@root, "lib")
  @builder Path.join(@lib, "ose_web/content/adapters/compiled_snapshot.ex")

  # Modules that open, read, list, or write files. A reference to one is a violation outside the builder.
  @file_modules [
    File,
    :file,
    :filelib,
    :prim_file,
    :erl_prim_loader,
    :dets,
    :disk_log,
    :erl_tar,
    :zip
  ]

  # Atoms that name a file or command module, so passing one to a function that runs another module is a violation too.
  @denied_atoms [
    :file,
    :filelib,
    :prim_file,
    :erl_prim_loader,
    :dets,
    :disk_log,
    :erl_tar,
    :zip,
    :os,
    :ets
  ]

  # Modules that the bare-name checks below already cover. Importing one brings in no name the checks miss: send_file is
  # caught wherever it is called bare, so importing Plug.Conn is not itself a read. An alias is not exempt, because it
  # lets a call escape those checks as Conn.send_file.
  @named_checked [Plug.Conn]

  # Modules whose functions run another module, function, or process: a denied atom passed to one is a violation.
  @indirect_callers [Function, Task, Process, Kernel, Agent, GenServer, :erlang, :proc_lib]

  # Functions that open a file, read one, send one, or run a command, from modules that also do pure work.
  @file_functions %{
    Code => [
      :require_file,
      :compile_file,
      :eval_file,
      :load_file,
      :eval_string,
      :eval_quoted,
      :compile_string
    ],
    EEx => [:compile_file, :eval_file],
    IO => [:binread, :read, :gets, :getn, :stream, :binstream],
    Path => [:wildcard],
    Plug.Conn => [:send_file],
    System => [:cmd, :shell],
    YamlElixir => [:read_from_file, :read_all_from_file],
    :os => [:cmd],
    Port => [:open],
    :erlang => [:open_port, :apply],
    :ets => [:file2tab, :tab2file],
    Kernel => [:apply]
  }

  defp violations(source, file \\ "nofile") do
    source
    |> Code.string_to_quoted!(file: file)
    |> Macro.prewalk([], &collect/2)
    |> elem(1)
    |> Enum.reverse()
    |> Enum.map(fn {line, what} -> "#{file}:#{line}: #{what}" end)
  end

  defp collect({{:., meta, [mod, fun]}, _, args} = node, acc)
       when is_atom(fun) and is_list(args) do
    module = module_of(mod)

    if module != nil and (denied_call?(module, fun) or indirect_file_call?(module, args)),
      do: {node, [{line(meta), "#{inspect(module)}.#{fun}"} | acc]},
      else: {node, acc}
  end

  defp collect({op, meta, [{:__aliases__, _, parts} | _]} = node, acc)
       when op in [:alias, :import, :require] do
    module = module_named(parts)

    if module != nil and
         (file_module?(module) or
            (Map.has_key?(@file_functions, module) and not named_import?(op, module))),
       do: {node, [{line(meta), "#{op} #{inspect(module)}"} | acc]},
       else: {node, acc}
  end

  defp collect({:__aliases__, meta, parts} = node, acc) do
    module = module_named(parts)

    if module != nil and file_module?(module),
      do: {node, [{line(meta), "reference to #{inspect(module)}"} | acc]},
      else: {node, acc}
  end

  defp collect({:apply, meta, args} = node, acc) when is_list(args) and length(args) in [2, 3] do
    {node, [{line(meta), "apply/#{length(args)}"} | acc]}
  end

  defp collect({:send_file, meta, args} = node, acc)
       when is_list(args) and length(args) in 2..5 do
    {node, [{line(meta), "send_file/#{length(args)}"} | acc]}
  end

  defp collect(node, acc), do: {node, acc}

  defp module_of({:__aliases__, _, parts}), do: module_named(parts)
  defp module_of(atom) when is_atom(atom), do: atom
  defp module_of(_), do: nil

  # An alias that names no existing module cannot be one of the denied modules, so it is not turned into an atom.
  defp module_named(parts) do
    Module.safe_concat(parts)
  rescue
    ArgumentError -> nil
  end

  defp file_module?(module) do
    name = inspect(module)
    module in @file_modules or String.starts_with?(name, "File.")
  end

  defp denied_call?(module, fun) do
    module in @file_modules or fun in Map.get(@file_functions, module, [])
  end

  defp named_import?(op, module), do: op == :import and module in @named_checked

  defp indirect_file_call?(module, args) do
    module in @indirect_callers and Enum.any?(args, &(&1 in @denied_atoms))
  end

  defp line(meta), do: Keyword.get(meta, :line, 0)

  defp production_sources do
    pattern = Path.join(@lib, "**/*.ex")
    for file <- Path.wildcard(pattern), file != @builder, do: file
  end

  test "no production module outside the build-time snapshot statically references a file or command API" do
    offenders =
      for file <- production_sources(),
          violation <- violations(File.read!(file), file),
          do: Path.relative_to(violation, @root)

    assert offenders == []
  end

  test "the build-time snapshot is the one module that reads a content file" do
    assert violations(File.read!(@builder), @builder) != []
    assert File.read!(@builder) =~ "&File.read/1"
  end

  test "the check catches each static form of a file or command API" do
    reads = [
      "File.read!(path)",
      "File.read(path)",
      "File.stream!(path)",
      "File.open(path, [:read])",
      "File.ls!(path)",
      "File.cwd!()",
      "%File.Stream{path: path}",
      ":file.read_file(path)",
      ":file.open(path, [:read])",
      ":filelib.wildcard(pattern)",
      "&File.read/1",
      "&:file.read_file/1",
      "alias File, as: F",
      "import File",
      "import File, only: [read: 1]",
      "require File",
      "apply(File, :read, [path])",
      "Kernel.apply(File, :read, [path])",
      "apply(:file, :read_file, [path])",
      "alias Path, as: P",
      "import Path",
      "Path.wildcard(pattern)",
      "import IO",
      "IO.binread(device, 10)",
      "IO.read(:stdio, :line)",
      "Code.require_file(path)",
      "Code.eval_file(path)",
      "EEx.eval_file(path)",
      "System.cmd(\"cat\", [path])",
      "System.shell(\"cat \" <> path)",
      ":os.cmd(~c\"cat x\")",
      "Port.open({:spawn, \"cat\"}, [])",
      ":erlang.open_port({:spawn, \"cat\"}, [])",
      ":ets.file2tab(path)",
      ":dets.open_file(path)",
      ":erl_tar.extract(path)",
      "Plug.Conn.send_file(device, 200, path)",
      "&Plug.Conn.send_file/5",
      "send_file(device, 200, path)",
      "device |> send_file(200, path)",
      "alias Plug.Conn\n    Conn.send_file(device, 200, path)",
      "YamlElixir.read_from_file(path)",
      "YamlElixir.read_all_from_file(path)",
      "Function.capture(:file, :read_file, 1)",
      "Task.async(:os, :cmd, [~c\"cat x\"])"
    ]

    for snippet <- reads do
      source =
        "defmodule Probe do\n  def read(path, pattern, device) do\n    #{snippet}\n  end\nend"

      assert violations(source) != [], "not caught: #{snippet}"
    end
  end

  test "ordinary work is not flagged, including lookups that name a file or os key" do
    source = """
    defmodule Probe do
      def work(text, opts, meta) do
        IO.puts(String.upcase(text))
        Path.join("content", text)
        Enum.map([1, 2], &(&1 + 1))
        Keyword.get(opts, :file)
        Map.get(meta, :os)
        Task.async(fn -> text end)
      end
    end
    """

    assert violations(source) == []
  end

  test "no production module reads the content directory from the environment or names its setting" do
    offenders =
      for file <- production_sources(),
          File.read!(file) =~ ~r/OSE_WEB_CONTENT_DIR|:content_dir\b/,
          do: Path.relative_to(file, @root)

    assert offenders == []
  end
end
