defmodule OseWeb.ContentBuildArchitectureTest do
  @moduledoc """
  Architecture proof for the content source: the site content is read only while the build compiles. Only the build-time
  snapshot may touch a file or run a command. Every other production module is checked by its syntax tree against the
  ways Elixir and Erlang open, read, list or run anything: a call, a reference, an alias, an import, a capture, or a
  dynamic apply. A read that does not go through File.read is caught too.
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

  # Functions that open a file, read one, or run a command, from modules that also do pure work.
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
    System => [:cmd],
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

  defp collect({{:., meta, [mod, fun]}, _, _} = node, acc) when is_atom(fun) do
    module = module_of(mod)

    if module != nil and denied_call?(module, fun),
      do: {node, [{line(meta), "#{inspect(module)}.#{fun}"} | acc]},
      else: {node, acc}
  end

  defp collect({op, meta, [{:__aliases__, _, parts} | _]} = node, acc)
       when op in [:alias, :import, :require] do
    module = module_named(parts)

    if module != nil and (module in @file_modules or Map.has_key?(@file_functions, module)),
      do: {node, [{line(meta), "#{op} #{inspect(module)}"} | acc]},
      else: {node, acc}
  end

  defp collect({:__aliases__, meta, parts} = node, acc) do
    module = module_named(parts)

    if module != nil and module in @file_modules,
      do: {node, [{line(meta), "reference to #{inspect(module)}"} | acc]},
      else: {node, acc}
  end

  defp collect({:apply, meta, args} = node, acc) when is_list(args) and length(args) in [2, 3] do
    {node, [{line(meta), "apply/#{length(args)}"} | acc]}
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

  defp denied_call?(module, fun) do
    module in @file_modules or fun in Map.get(@file_functions, module, [])
  end

  defp line(meta), do: Keyword.get(meta, :line, 0)

  defp production_sources do
    pattern = Path.join(@lib, "**/*.ex")
    for file <- Path.wildcard(pattern), file != @builder, do: file
  end

  test "no production module outside the build-time snapshot opens, reads, lists, or runs a file" do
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

  test "the check catches a read through File.read and through every other file or command API" do
    reads = [
      "File.read!(path)",
      "File.read(path)",
      "File.stream!(path)",
      "File.open(path, [:read])",
      "File.ls!(path)",
      "File.cwd!()",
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
      ":os.cmd(~c\"cat x\")",
      "Port.open({:spawn, \"cat\"}, [])",
      ":erlang.open_port({:spawn, \"cat\"}, [])",
      ":ets.file2tab(path)",
      ":dets.open_file(path)",
      ":erl_tar.extract(path)"
    ]

    for snippet <- reads do
      source =
        "defmodule Probe do\n  def read(path, pattern, device) do\n    #{snippet}\n  end\nend"

      assert violations(source) != [], "not caught: #{snippet}"
    end
  end

  test "ordinary work is not flagged" do
    source = """
    defmodule Probe do
      def work(text) do
        IO.puts(String.upcase(text))
        Path.join("content", text)
        Enum.map([1, 2], &(&1 + 1))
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
