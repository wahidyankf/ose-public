defmodule OseWeb.CompiledSnapshotIntegrationTest do
  @moduledoc """
  Integration proof that the site content is compiled into the build: the compiled snapshot holds the pages of the
  content directory, and every file and directory under that directory is a recompile trigger.
  """

  use ExUnit.Case, async: true

  alias OseWeb.Content.Adapters.BuildCheck
  alias OseWeb.Content.Adapters.CompiledSnapshot
  alias OseWeb.Content.Adapters.FileStore
  alias OseWeb.Content.Adapters.SnapshotStore
  alias OseWeb.Content.Domain.Page
  alias OseWeb.Test.DiskContent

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

  test "a content file the store would drop is reported by the build check" do
    dir = Path.join(System.tmp_dir!(), "build-check-#{System.unique_integer([:positive])}")
    updates = Path.join(dir, "updates")
    about = Path.join(dir, "about.md")
    broken = Path.join(updates, "2026-02-04-broken.md")
    File.mkdir_p!(updates)
    on_exit(fn -> File.rm_rf!(dir) end)
    File.write!(about, "---\ntitle: About\n---\n# About\n")
    File.write!(broken, "no front matter here\n")

    pattern = Path.join(dir, "**/*.md")
    paths = Path.wildcard(pattern)
    files = Enum.map(paths, &Path.relative_to(&1, dir))
    store = FileStore.new(dir, DiskContent.io())
    snapshot = SnapshotStore.build(store)

    assert BuildCheck.verify(files, snapshot) == {:error, ["2026-02-04-broken"]}
  end
end
