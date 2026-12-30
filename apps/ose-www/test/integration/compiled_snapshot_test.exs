defmodule OseWeb.CompiledSnapshotIntegrationTest do
  @moduledoc """
  Integration proof that the site content is compiled into the build: the compiled snapshot holds the pages of the
  content directory, and every file and directory under that directory is a recompile trigger.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Adapters.CompiledSnapshot
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Content.Domain.Page

  @dir CompiledSnapshot.content_dir()

  test "the compiled snapshot holds the about page and every update file of the content directory" do
    snapshot = CompiledSnapshot.snapshot()

    files =
      @dir
      |> Path.join("updates")
      |> File.ls!()
      |> Enum.filter(&(String.ends_with?(&1, ".md") and not String.starts_with?(&1, "_")))
      |> Enum.map(&Path.basename(&1, ".md"))

    assert %Page{title: _} = snapshot.about

    slugs =
      snapshot.updates
      |> Enum.map(& &1.slug)
      |> Enum.sort()

    assert Enum.sort(files) == slugs
    assert SnapshotStore.ready?(snapshot)
  end

  test "every file and directory under the content directory is a recompile trigger" do
    tracked = CompiledSnapshot.external_resources()
    pattern = Path.join(@dir, "**/*")

    assert @dir in tracked

    for path <- Path.wildcard(pattern) do
      assert path in tracked,
             "#{path} is not tracked, so a change to it would not recompile the snapshot"
    end
  end
end
